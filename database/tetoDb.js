import { getDbInfo, hasPostgresConfig, loadDb, saveDb } from './store.js'

export const ALLOWED_MOODS = [
  'tsundere_animada',
  'dramatica',
  'alegre',
  'cansada',
  'sarcástica',
  'cercana'
]

export function getOrCreateChat(db, chatId) {
  if (!db.chats[chatId]) {
    db.chats[chatId] = {
      prefix: '#',
      muted: false,
      mood: 'tsundere_animada',
      history: []
    }
  }
  return db.chats[chatId]
}

export function getOrCreateUser(db, userId) {
  if (!db.users[userId]) {
    db.users[userId] = {
      nickname: null,
      affection: 10,
      memories: []
    }
  }
  return db.users[userId]
}

export function addUserMemory(userRecord, note) {
  const clean = String(note || '').trim()
  if (!clean) return false
  if (!userRecord.memories.includes(clean)) {
    userRecord.memories.push(clean)
    userRecord.memories = userRecord.memories.slice(-40)
  }
  return true
}

export function removeUserMemory(userRecord, query) {
  const clean = String(query || '').trim().toLowerCase()
  if (!clean) return { removed: false, count: 0 }

  const before = userRecord.memories.length
  userRecord.memories = userRecord.memories.filter(
    item => !item.toLowerCase().includes(clean)
  )
  const removedCount = before - userRecord.memories.length
  return { removed: removedCount > 0, count: removedCount }
}

export function adjustAffection(userRecord, delta) {
  const num = Number(delta)
  if (Number.isNaN(num)) return userRecord.affection
  const clampedDelta = Math.max(-10, Math.min(10, num))
  userRecord.affection = Math.max(
    -50,
    Math.min(100, (userRecord.affection ?? 10) + clampedDelta)
  )
  return userRecord.affection
}

export function setChatMood(chatRecord, mood) {
  const clean = String(mood || '').trim()
  if (!clean) return chatRecord.mood
  chatRecord.mood = clean
  return chatRecord.mood
}

export function appendChatHistory(chatRecord, role, text, limit = 12) {
  const cleanText = String(text || '').trim()
  if (!cleanText) return
  chatRecord.history.push({
    role: role === 'teto' ? 'teto' : 'user',
    text: cleanText,
    ts: Date.now()
  })
  chatRecord.history = chatRecord.history.slice(-limit)
}

export { getDbInfo, hasPostgresConfig, loadDb, saveDb }
