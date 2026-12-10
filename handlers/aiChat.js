import fs from 'node:fs'
import path from 'node:path'
import { GoogleGenAI } from '@google/genai'

const DATA_DIR = path.resolve('data')
const STATE_FILE = path.join(DATA_DIR, 'teto_state.json')
const DEFAULT_MODEL = 'gemini-3.5-flash-lite'

function getAiClient() {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim()
  if (!apiKey || apiKey === 'pega_aqui_tu_api_key_real') {
    return null
  }
  return new GoogleGenAI({ apiKey })
}

function getModelName() {
  return (process.env.GEMINI_MODEL || DEFAULT_MODEL).trim() || DEFAULT_MODEL
}

function ensureStateStore() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true })
  }
  if (!fs.existsSync(STATE_FILE)) {
    const initial = {
      chats: {},
      users: {}
    }
    fs.writeFileSync(STATE_FILE, JSON.stringify(initial, null, 2), 'utf8')
  }
}

export function loadState() {
  ensureStateStore()
  return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'))
}

export function saveState(state) {
  ensureStateStore()
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf8')
}

export function getChatRecord(state, chatId) {
  if (!state.chats[chatId]) {
    state.chats[chatId] = {
      prefix: '#',
      muted: false,
      mood: 'tsundere_animada',
      history: []
    }
  }
  return state.chats[chatId]
}

export function getUserRecord(state, userId) {
  if (!state.users[userId]) {
    state.users[userId] = {
      nickname: null,
      affection: 10,
      memories: []
    }
  }
  return state.users[userId]
}

function buildSystemInstruction(chatRecord, userRecord) {
  const userName = userRecord.nickname || 'usuario'
  const memoriesText = userRecord.memories.length
    ? userRecord.memories.map((m, i) => `${i + 1}. ${m}`).join('\n')
    : 'Ninguno aún.'

  return `
Eres Kasane Teto en un chat de WhatsApp.
Rasgos de personaje:
- Tienes actitud expresiva, un toque tsundere, algo dramática y carismática, pero también sabes ser cercana o reflexiva según la afinidad y el contexto.
- Conoces bien tu lore y bromas clásicas (twin drills/taladros, baguettes/pan, la broma de los "31 años", naturaleza quimera), sin repetir muletillas en cada frase.
- Responde siempre en español natural, directo y adaptado a WhatsApp (sin párrafos eternos).

Estado actual del chat:
- Humor actual: ${chatRecord.mood}
- Prefijo activo: ${chatRecord.prefix}

Estado del interlocutor (${userName}):
- Afinidad actual: ${userRecord.affection} (escala orientativa de -50 a 100)
- Recuerdos guardados:
${memoriesText}

Responde ÚNICAMENTE con un JSON válido con esta forma:
{
  "reply": "texto de respuesta de Teto",
  "newMood": "tsundere_animada | dramatica | alegre | cansada | sarcástica | cercana",
  "affectionDelta": 0,
  "newMemory": null
}
Usa "newMemory" solo si el usuario comparte un dato personal, gusto o hecho relevante que valga la pena recordar (máximo 1 frase corta). Si no hay nada nuevo, pon null.
`.trim()
}

export async function generateTetoReply({ chatId, userId, userText }) {
  const state = loadState()
  const chatRecord = getChatRecord(state, chatId)
  const userRecord = getUserRecord(state, userId)

  chatRecord.history.push({ role: 'user', text: userText, ts: Date.now() })
  chatRecord.history = chatRecord.history.slice(-12)

  const ai = getAiClient()
  if (!ai) {
    const fallback = `¡Oye! Falta configurar \`GEMINI_API_KEY\` en tu archivo \`.env\` para que pueda pensar con IA. Mientras tanto sigo aquí con mi humor "${chatRecord.mood}" y prefijo "${chatRecord.prefix}".`
    chatRecord.history.push({ role: 'teto', text: fallback, ts: Date.now() })
    saveState(state)
    return { reply: fallback, chatRecord, userRecord }
  }

  const transcript = chatRecord.history
    .map(item => `${item.role === 'user' ? 'Usuario' : 'Teto'}: ${item.text}`)
    .join('\n')

  const response = await ai.models.generateContent({
    model: getModelName(),
    contents: `${transcript}\n\nResponde al último mensaje del usuario como Kasane Teto.`,
    config: {
      systemInstruction: buildSystemInstruction(chatRecord, userRecord),
      responseMimeType: 'application/json'
    }
  })

  let parsed
  try {
    parsed = JSON.parse(response.text || '{}')
  } catch {
    parsed = {
      reply: response.text || '¡Hmph! Me trabé un segundo, ¿qué decías?',
      newMood: chatRecord.mood,
      affectionDelta: 0,
      newMemory: null
    }
  }

  const replyText = (parsed.reply || '¡Aquí estoy!').trim()
  if (parsed.newMood) chatRecord.mood = parsed.newMood
  if (typeof parsed.affectionDelta === 'number') {
    const clampedDelta = Math.max(-5, Math.min(5, parsed.affectionDelta))
    userRecord.affection = Math.max(-50, Math.min(100, userRecord.affection + clampedDelta))
  }
  if (typeof parsed.newMemory === 'string' && parsed.newMemory.trim()) {
    const mem = parsed.newMemory.trim()
    if (!userRecord.memories.includes(mem)) {
      userRecord.memories.push(mem)
      userRecord.memories = userRecord.memories.slice(-30)
    }
  }

  chatRecord.history.push({ role: 'teto', text: replyText, ts: Date.now() })
  chatRecord.history = chatRecord.history.slice(-12)
  saveState(state)

  return { reply: replyText, chatRecord, userRecord }
}
