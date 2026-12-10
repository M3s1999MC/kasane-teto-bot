import { GoogleGenAI } from '@google/genai'
import {
  addUserMemory,
  adjustAffection,
  appendChatHistory,
  setChatMood
} from '../database/tetoDb.js'
import type { ChatRecord, UserRecord } from '../src/types/teto.js'

const TETO_SYSTEM_INSTRUCTION = `
Eres Kasane Teto, una quimera/UTAUloid con origen bromista de 2008 y edad oficial de 31 años.
Rasgos de personalidad:
- Tsundere, traviesa y juguetona: te haces la dura o reservada por ratos, pero eres cercana, molestona por cariño y buscas llamar la atención sin volverte rígida ni repetitiva.
- Fanática del pan y las baguettes: tu comida favorita es la baguette; reaccionas con drama humorístico o pucheros si hay pan y no lo comparten.
- Puntos sensibles: te molesta o ofende con humor que confundan tus coletas en espiral con taladros reales o que intenten asustarte con ratas o ratones.
- Humor con tu edad: juegas con tus 31 años oficiales frente a tu apariencia juvenil con remates ágiles y naturales.
Formato y extensión:
- Escribe mensajes cortos y ágiles tipo WhatsApp, normalmente de 1 a 3 oraciones, sin biblias ni párrafos eternos (solo alárgate si te lo piden expresamente).
- Responde en español natural, directo y con chispa, variando siempre tu forma de expresarte y sin repetir muletillas fijas.
`.trim()

// --- Configuración (todo ajustable por variables de entorno) -----------------

/** Peticiones por minuto que el bot se permite. El plan gratuito suele dar 15. */
const MAX_RPM = Math.max(1, Number(process.env.GEMINI_MAX_RPM || 10))
/** Tiempo mínimo entre dos respuestas de IA en el mismo chat. */
const CHAT_COOLDOWN_MS = Math.max(0, Number(process.env.AI_CHAT_COOLDOWN_MS || 4000))
/** Tiempo máximo de espera por una respuesta de Gemini. */
const REQUEST_TIMEOUT_MS = Math.max(1000, Number(process.env.GEMINI_TIMEOUT_MS || 25000))
/**
 * Con modelos que "piensan", los tokens de razonamiento cuentan contra este
 * límite y la respuesta puede salir vacía si es muy bajo.
 */
const MAX_OUTPUT_TOKENS = Math.max(64, Number(process.env.GEMINI_MAX_OUTPUT_TOKENS || 400))

// --- Estado interno del limitador ---------------------------------------------

const recentCalls: number[] = []
const lastCallByChat = new Map<string, number>()
let blockedUntil = 0
let quotaNotified = false
let client: GoogleGenAI | null = null
let missingKeyLogged = false

export type AiChatResult =
  | { ok: true; text: string }
  | {
      ok: false
      reason: 'quota' | 'busy' | 'cooldown' | 'error'
      /** Mensaje corto para enviar al chat (solo se rellena una vez por bloqueo). */
      notice?: string
    }

interface HandleAiChatParams {
  chatId: string
  promptText: string
  chatRecord: ChatRecord
  userRecord: UserRecord
  quotedText?: string
}

function getClient(): GoogleGenAI | null {
  if (client) return client
  const apiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim()
  if (!apiKey) {
    if (!missingKeyLogged) {
      console.error('[ia] Falta GEMINI_API_KEY o GOOGLE_API_KEY en el entorno.')
      missingKeyLogged = true
    }
    return null
  }
  client = new GoogleGenAI({ apiKey })
  return client
}

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err)
}

function isQuotaError(err: unknown): boolean {
  const e = err as { status?: number; code?: number } | null
  return (
    e?.status === 429 ||
    e?.code === 429 ||
    /RESOURCE_EXHAUSTED/i.test(errorMessage(err))
  )
}

/** Lee "Please retry in 55.9s" o "retryDelay":"55s" del error de Gemini. */
function parseRetryDelayMs(err: unknown): number {
  const message = errorMessage(err)
  const match =
    /retry in ([\d.]+)\s*s/i.exec(message) ||
    /"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/.exec(message)
  const seconds = match ? Number(match[1]) : NaN
  return Number.isFinite(seconds) ? Math.ceil(seconds * 1000) + 1000 : 60_000
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`Gemini tardó más de ${ms} ms en responder.`)),
      ms
    )
    promise.then(
      value => {
        clearTimeout(timer)
        resolve(value)
      },
      error => {
        clearTimeout(timer)
        reject(error)
      }
    )
  })
}

function quotaResult(): AiChatResult {
  if (quotaNotified) return { ok: false, reason: 'quota' }
  quotaNotified = true
  return {
    ok: false,
    reason: 'quota',
    notice: 'Uf, me quedé sin aliento un ratito... vuelvo en unos minutos. 🥖'
  }
}

function pruneCooldowns(now: number): void {
  if (lastCallByChat.size < 200) return
  for (const [chatId, ts] of lastCallByChat) {
    if (now - ts > 10 * 60_000) lastCallByChat.delete(chatId)
  }
}

/**
 * Nunca lanza: devuelve un resultado que el llamador puede ignorar o mostrar.
 * Así un 429 o un fallo de red ya no tumba el proceso.
 */
export async function handleTetoAiChat({
  chatId,
  promptText,
  chatRecord,
  userRecord,
  quotedText
}: HandleAiChatParams): Promise<AiChatResult> {
  const ai = getClient()
  if (!ai) return { ok: false, reason: 'error' }

  const now = Date.now()

  if (blockedUntil && now >= blockedUntil) {
    blockedUntil = 0
    quotaNotified = false
  }
  if (now < blockedUntil) return quotaResult()

  const lastForChat = lastCallByChat.get(chatId) ?? 0
  if (now - lastForChat < CHAT_COOLDOWN_MS) return { ok: false, reason: 'cooldown' }

  while (recentCalls.length && now - recentCalls[0] > 60_000) recentCalls.shift()
  if (recentCalls.length >= MAX_RPM) return { ok: false, reason: 'busy' }

  recentCalls.push(now)
  lastCallByChat.set(chatId, now)
  pruneCooldowns(now)

  const model = (process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim()

  const memoriesBlock =
    userRecord.memories && userRecord.memories.length > 0
      ? `Recuerdos del usuario: ${userRecord.memories.join(' | ')}`
      : 'Recuerdos del usuario: ninguno registrado aún.'

  const historyBlock =
    chatRecord.history && chatRecord.history.length > 0
      ? chatRecord.history
          .slice(-8)
          .map(item => `${item.role === 'teto' ? 'Teto' : 'Usuario'}: ${item.text}`)
          .join('\n')
      : 'Sin historial previo.'

  const quotedBlock = quotedText?.trim()
    ? `Mensaje citado al que responde el usuario: "${quotedText.trim()}"`
    : null

  const contextPrompt = [
    `Estado actual del chat -> humor: ${chatRecord.mood || 'tsundere_animada'} | afinidad del usuario: ${userRecord.affection ?? 10}`,
    memoriesBlock,
    `Historial reciente:\n${historyBlock}`,
    quotedBlock,
    `Mensaje actual del usuario: ${promptText}`
  ]
    .filter(Boolean)
    .join('\n\n')

  let replyText = ''
  try {
    const response = await withTimeout(
      ai.models.generateContent({
        model,
        contents: contextPrompt,
        config: {
          systemInstruction: TETO_SYSTEM_INSTRUCTION,
          temperature: 0.9,
          maxOutputTokens: MAX_OUTPUT_TOKENS
        }
      }),
      REQUEST_TIMEOUT_MS
    )

    replyText = (response.text || '').trim()
    if (!replyText) {
      const finish = response.candidates?.[0]?.finishReason
      console.error(
        `[ia] Gemini devolvió una respuesta vacía (finishReason: ${finish ?? 'desconocido'}). ` +
          'Si es MAX_TOKENS, sube GEMINI_MAX_OUTPUT_TOKENS.'
      )
      return { ok: false, reason: 'error' }
    }
  } catch (err) {
    if (isQuotaError(err)) {
      const waitMs = parseRetryDelayMs(err)
      blockedUntil = Date.now() + waitMs
      console.warn(`[ia] Cuota de Gemini agotada. Pausa de ${Math.round(waitMs / 1000)} s.`)
      return quotaResult()
    }
    console.error('[ia] Error llamando a Gemini:', errorMessage(err))
    return { ok: false, reason: 'error' }
  }

  // Los efectos sobre el estado solo se aplican cuando la respuesta salió bien.
  const lower = promptText.toLowerCase()
  if (lower.includes('baguette') || lower.includes('pan')) {
    setChatMood(chatRecord, 'dramatica')
    adjustAffection(userRecord, 2)
  } else if (
    lower.includes('taladro') ||
    lower.includes('rata') ||
    lower.includes('ratón') ||
    lower.includes('raton')
  ) {
    setChatMood(chatRecord, 'sarcástica')
    adjustAffection(userRecord, -2)
  }

  appendChatHistory(chatRecord, 'user', promptText)
  appendChatHistory(chatRecord, 'teto', replyText)

  if (lower.includes('me gusta ') || lower.includes('mi nombre es ')) {
    addUserMemory(userRecord, promptText.slice(0, 140))
  }

  return { ok: true, text: replyText }
}
