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
Responde en español natural, directo y con chispa.
`.trim()

interface HandleAiChatParams {
  promptText: string
  chatRecord: ChatRecord
  userRecord: UserRecord
}

export async function handleTetoAiChat({
  promptText,
  chatRecord,
  userRecord
}: HandleAiChatParams): Promise<string> {
  const apiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim()
  if (!apiKey) {
    return '¡Hmph! No configuraron `GEMINI_API_KEY` todavía, así que no puedo sacar todo mi repertorio de charlas.'
  }

  const model = (process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim()
  const ai = new GoogleGenAI({ apiKey })

  const lower = promptText.toLowerCase()
  if (lower.includes('baguette') || lower.includes('pan')) {
    setChatMood(chatRecord, 'dramatica')
    adjustAffection(userRecord, 2)
  } else if (lower.includes('taladro') || lower.includes('rata') || lower.includes('ratón') || lower.includes('raton')) {
    setChatMood(chatRecord, 'sarcástica')
    adjustAffection(userRecord, -2)
  }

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

  const contextPrompt = [
    `Estado actual del chat -> humor: ${chatRecord.mood || 'tsundere_animada'} | afinidad del usuario: ${userRecord.affection ?? 10}`,
    memoriesBlock,
    `Historial reciente:\n${historyBlock}`,
    `Mensaje actual del usuario: ${promptText}`
  ].join('\n\n')

  const response = await ai.models.generateContent({
    model,
    contents: contextPrompt,
    config: {
      systemInstruction: TETO_SYSTEM_INSTRUCTION,
      temperature: 0.85
    }
  })

  const replyText = (response.text || '').trim() || '¡Hmph! Me quedé sin palabras por un segundo, ¿y qué?'

  appendChatHistory(chatRecord, 'user', promptText)
  appendChatHistory(chatRecord, 'teto', replyText)

  if (lower.includes('me gusta ') || lower.includes('mi nombre es ')) {
    addUserMemory(userRecord, promptText.slice(0, 140))
  }

  return replyText
}
