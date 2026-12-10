import fs from 'node:fs'
import path from 'node:path'

const DB_DIR = path.resolve('database')
const DATA_DIR = path.resolve('data')
const DB_FILE = path.join(DB_DIR, 'teto_db.json')
const LEGACY_STATE_FILE = path.join(DATA_DIR, 'teto_state.json')
const BACKUP_FILE = path.join(DB_DIR, 'teto_db.bak.json')

const DEFAULT_DB = {
  meta: {
    version: 1,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  chats: {},
  users: {}
}

function ensureDirs() {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true })
  }
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true })
  }
}

function normalizeDb(raw) {
  const base = {
    meta: {
      version: 1,
      createdAt: raw?.meta?.createdAt || new Date().toISOString(),
      updatedAt: raw?.meta?.updatedAt || new Date().toISOString()
    },
    chats: raw?.chats && typeof raw.chats === 'object' ? raw.chats : {},
    users: raw?.users && typeof raw.users === 'object' ? raw.users : {}
  }

  for (const [chatId, chat] of Object.entries(base.chats)) {
    base.chats[chatId] = {
      prefix: typeof chat?.prefix === 'string' && chat.prefix.trim() ? chat.prefix.trim() : '#',
      muted: Boolean(chat?.muted),
      mood: typeof chat?.mood === 'string' && chat.mood.trim() ? chat.mood.trim() : 'tsundere_animada',
      history: Array.isArray(chat?.history) ? chat.history.slice(-15) : []
    }
  }

  for (const [userId, user] of Object.entries(base.users)) {
    const rawAff = typeof user?.affection === 'number' && !Number.isNaN(user.affection)
      ? user.affection
      : 10

    base.users[userId] = {
      nickname: typeof user?.nickname === 'string' && user.nickname.trim() ? user.nickname.trim() : null,
      affection: Math.max(-50, Math.min(100, rawAff)),
      memories: Array.isArray(user?.memories)
        ? Array.from(new Set(user.memories.map(m => String(m).trim()).filter(Boolean))).slice(-40)
        : []
    }
  }

  return base
}

export function loadDb() {
  ensureDirs()

  if (fs.existsSync(DB_FILE)) {
    try {
      const content = fs.readFileSync(DB_FILE, 'utf8')
      return normalizeDb(JSON.parse(content))
    } catch (err) {
      console.error('Error leyendo teto_db.json, intentando respaldo:', err?.message || err)
      if (fs.existsSync(BACKUP_FILE)) {
        try {
          const bak = fs.readFileSync(BACKUP_FILE, 'utf8')
          return normalizeDb(JSON.parse(bak))
        } catch {}
      }
      return normalizeDb(DEFAULT_DB)
    }
  }

  // Migración automática si existía el archivo previo en data/teto_state.json
  if (fs.existsSync(LEGACY_STATE_FILE)) {
    try {
      const legacyRaw = JSON.parse(fs.readFileSync(LEGACY_STATE_FILE, 'utf8'))
      const migrated = normalizeDb(legacyRaw)
      saveDb(migrated)
      return migrated
    } catch {}
  }

  const fresh = normalizeDb(DEFAULT_DB)
  saveDb(fresh)
  return fresh
}

export function saveDb(db) {
  ensureDirs()
  const normalized = normalizeDb(db)
  normalized.meta.updatedAt = new Date().toISOString()

  const payload = JSON.stringify(normalized, null, 2)
  const tempFile = `${DB_FILE}.${process.pid}.tmp`

  if (fs.existsSync(DB_FILE)) {
    try {
      fs.copyFileSync(DB_FILE, BACKUP_FILE)
    } catch {}
  }

  fs.writeFileSync(tempFile, payload, 'utf8')
  fs.renameSync(tempFile, DB_FILE)
  return normalized
}

export function getDbPaths() {
  return {
    dbDir: DB_DIR,
    dbFile: DB_FILE,
    backupFile: BACKUP_FILE
  }
}
