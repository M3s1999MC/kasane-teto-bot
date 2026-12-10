import { getDbInfo, hasPostgresConfig, loadDb, saveDb } from './store.js'
import type { ChatRecord, DbState, HistoryEntry, TetoMood, UserRecord } from '../src/types/teto.js'

export const ALLOWED_MOODS: readonly TetoMood[] = [
  'tsundere_animada',
  'dramatica',
  'alegre',
  'cansada',
  'sarcástica',
  'cercana'
]

export function getOrCreateChat(db: DbState, chatId: string): ChatRecord {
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

export function getOrCreateUser(db: DbState, userId: string): UserRecord {
  if (!db.users[userId]) {
    db.users[userId] = {
      nickname: null,
      affection: 10,
      memories: []
    }
  }
  return db.users[userId]
}

export function addUserMemory(userRecord: UserRecord, note: string): boolean {
  const clean = String(note || '').trim()
  if (!clean) return false
  const current = Array.isArray(userRecord.memories) ? userRecord.memories : []
  if (!current.includes(clean)) {
    userRecord.memories = [...current, clean].slice(-40)
  }
  return true
}

export function removeUserMemory(
  userRecord: UserRecord,
  query: string
): { removed: boolean; count: number } {
  const clean = String(query || '').trim().toLowerCase()
  const current = Array.isArray(userRecord.memories) ? userRecord.memories : []
  if (!clean) return { removed: false, count: 0 }

  const filtered = current.filter(item => !item.toLowerCase().includes(clean))
  const removedCount = current.length - filtered.length
  userRecord.memories = filtered
  return { removed: removedCount > 0, count: removedCount }
}

export function adjustAffection(userRecord: UserRecord, delta: number): number {
  const num = Number(delta)
  const base =
    typeof userRecord.affection === 'number' && !Number.isNaN(userRecord.affection)
      ? userRecord.affection
      : 10
  if (Number.isNaN(num)) {
    userRecord.affection = base
    return base
  }
  const clampedDelta = Math.max(-10, Math.min(10, num))
  userRecord.affection = Math.max(-50, Math.min(100, base + clampedDelta))
  return userRecord.affection
}

export function setChatMood(chatRecord: ChatRecord, mood: TetoMood | string): string {
  const clean = String(mood || '').trim()
  if (!clean) return chatRecord.mood || 'tsundere_animada'
  chatRecord.mood = clean
  return chatRecord.mood
}

export function appendChatHistory(
  chatRecord: ChatRecord,
  role: HistoryEntry['role'],
  text: string,
  limit = 12
): void {
  const cleanText = String(text || '').trim()
  if (!cleanText) return
  const normalizedRole: HistoryEntry['role'] = role === 'teto' ? 'teto' : 'user'
  const current: HistoryEntry[] = Array.isArray(chatRecord.history)
    ? chatRecord.history
    : []

  const nextHistory: HistoryEntry[] = [
    ...current,
    {
      role: normalizedRole,
      text: cleanText,
      ts: Date.now()
    }
  ].slice(-limit)

  chatRecord.history = nextHistory
}

export { getDbInfo, hasPostgresConfig, loadDb, saveDb, useStoreAuthState } from './store.js'
