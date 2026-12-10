import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import pg from 'pg'
import type { ChatRecord, DbState, UserRecord } from '../src/types/teto.js'

const { Pool } = pg

const DEFAULT_EXTERNAL_DB_FILE = path.resolve(
  process.cwd(),
  '..',
  'teto_bot_data',
  'teto_db.json'
)

const DEFAULT_DB: DbState = {
  meta: {
    version: 1,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  chats: {},
  users: {}
}

let pgPool: pg.Pool | null = null
let schemaInitialized = false

export function hasPostgresConfig(): boolean {
  return Boolean((process.env.DATABASE_URL || '').trim())
}

export function getExternalDbFilePath(): string {
  const customPath = (process.env.TETO_DB_PATH || '').trim()
  if (!customPath) return DEFAULT_EXTERNAL_DB_FILE

  if (customPath.startsWith('~/')) {
    return path.join(os.homedir(), customPath.slice(2))
  }
  return path.resolve(process.cwd(), customPath)
}

function getPgPool(): pg.Pool | null {
  if (!hasPostgresConfig()) return null
  if (!pgPool) {
    const connectionString = (process.env.DATABASE_URL || '').trim()
    const needsSsl =
      process.env.PGSSLMODE === 'require' ||
      connectionString.includes('sslmode=require') ||
      connectionString.includes('neon.tech')

    pgPool = new Pool({
      connectionString,
      max: Number(process.env.PG_POOL_MAX || 8),
      idleTimeoutMillis: 30000,
      ssl: needsSsl ? { rejectUnauthorized: false } : undefined
    })

    pgPool.on('error', err => {
      console.error('Error inesperado en el pool de PostgreSQL:', err?.message || err)
    })
  }
  return pgPool
}

export function normalizeDb(raw: Partial<DbState> | null | undefined): DbState {
  const rawChats = raw?.chats && typeof raw.chats === 'object' ? raw.chats : {}
  const rawUsers = raw?.users && typeof raw.users === 'object' ? raw.users : {}

  const chats: Record<string, ChatRecord> = {}
  for (const [chatId, chat] of Object.entries(rawChats)) {
    chats[chatId] = {
      prefix: typeof chat?.prefix === 'string' && chat.prefix.trim() ? chat.prefix.trim() : '#',
      muted: Boolean(chat?.muted),
      mood: typeof chat?.mood === 'string' && chat.mood.trim() ? chat.mood.trim() : 'tsundere_animada',
      history: Array.isArray(chat?.history) ? chat.history.slice(-15) : []
    }
  }

  const users: Record<string, UserRecord> = {}
  for (const [userId, user] of Object.entries(rawUsers)) {
    const rawAff =
      typeof user?.affection === 'number' && !Number.isNaN(user.affection)
        ? user.affection
        : 10

    users[userId] = {
      nickname:
        typeof user?.nickname === 'string' && user.nickname.trim()
          ? user.nickname.trim()
          : null,
      affection: Math.max(-50, Math.min(100, rawAff)),
      memories: Array.isArray(user?.memories)
        ? Array.from(
            new Set(user.memories.map(m => String(m).trim()).filter(Boolean))
          ).slice(-40)
        : []
    }
  }

  return {
    meta: {
      version: 1,
      createdAt: raw?.meta?.createdAt || new Date().toISOString(),
      updatedAt: raw?.meta?.updatedAt || new Date().toISOString()
    },
    chats,
    users
  }
}

async function ensurePgSchema(pool: pg.Pool): Promise<void> {
  if (schemaInitialized) return
  await pool.query(`
    CREATE TABLE IF NOT EXISTS teto_chats (
      chat_id TEXT PRIMARY KEY,
      prefix TEXT NOT NULL DEFAULT '#',
      muted BOOLEAN NOT NULL DEFAULT FALSE,
      mood TEXT NOT NULL DEFAULT 'tsundere_animada',
      history JSONB NOT NULL DEFAULT '[]'::jsonb,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS teto_users (
      user_id TEXT PRIMARY KEY,
      nickname TEXT,
      affection INTEGER NOT NULL DEFAULT 10,
      memories JSONB NOT NULL DEFAULT '[]'::jsonb,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `)
  schemaInitialized = true
}

function loadFromExternalFile(): DbState {
  const dbFile = getExternalDbFilePath()
  const dbDir = path.dirname(dbFile)
  const backupFile = `${dbFile}.bak.json`

  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true })
  }

  if (fs.existsSync(dbFile)) {
    try {
      const raw = JSON.parse(fs.readFileSync(dbFile, 'utf8')) as Partial<DbState>
      return normalizeDb(raw)
    } catch (err) {
      console.error('Error leyendo archivo externo de BD, probando respaldo:', (err as Error)?.message || err)
      if (fs.existsSync(backupFile)) {
        try {
          const bak = JSON.parse(fs.readFileSync(backupFile, 'utf8')) as Partial<DbState>
          return normalizeDb(bak)
        } catch {}
      }
      return normalizeDb(DEFAULT_DB)
    }
  }

  const fresh = normalizeDb(DEFAULT_DB)
  saveToExternalFile(fresh)
  return fresh
}

function saveToExternalFile(db: DbState): DbState {
  const dbFile = getExternalDbFilePath()
  const dbDir = path.dirname(dbFile)
  const backupFile = `${dbFile}.bak.json`
  const tempFile = `${dbFile}.${process.pid}.tmp`

  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true })
  }

  const normalized = normalizeDb(db)
  normalized.meta.updatedAt = new Date().toISOString()

  if (fs.existsSync(dbFile)) {
    try {
      fs.copyFileSync(dbFile, backupFile)
    } catch {}
  }

  fs.writeFileSync(tempFile, JSON.stringify(normalized, null, 2), 'utf8')
  fs.renameSync(tempFile, dbFile)
  return normalized
}

export async function loadDb(): Promise<DbState> {
  if (hasPostgresConfig()) {
    const pool = getPgPool()
    if (!pool) return loadFromExternalFile()
    await ensurePgSchema(pool)

    const [chatsRes, usersRes] = await Promise.all([
      pool.query('SELECT chat_id, prefix, muted, mood, history FROM teto_chats'),
      pool.query('SELECT user_id, nickname, affection, memories FROM teto_users')
    ])

    const chats: Record<string, ChatRecord> = {}
    for (const row of chatsRes.rows) {
      chats[String(row.chat_id)] = {
        prefix: String(row.prefix || '#'),
        muted: Boolean(row.muted),
        mood: String(row.mood || 'tsundere_animada'),
        history: Array.isArray(row.history) ? row.history : []
      }
    }

    const users: Record<string, UserRecord> = {}
    for (const row of usersRes.rows) {
      users[String(row.user_id)] = {
        nickname: row.nickname ? String(row.nickname) : null,
        affection: typeof row.affection === 'number' ? row.affection : 10,
        memories: Array.isArray(row.memories) ? row.memories.map(String) : []
      }
    }

    return normalizeDb({ chats, users })
  }

  return loadFromExternalFile()
}

export async function saveDb(db: DbState): Promise<DbState> {
  const normalized = normalizeDb(db)

  if (hasPostgresConfig()) {
    const pool = getPgPool()
    if (!pool) return saveToExternalFile(normalized)
    await ensurePgSchema(pool)

    const client = await pool.connect()
    try {
      await client.query('BEGIN')

      for (const [chatId, chat] of Object.entries(normalized.chats)) {
        await client.query(
          `
            INSERT INTO teto_chats (chat_id, prefix, muted, mood, history, updated_at)
            VALUES ($1, $2, $3, $4, $5::jsonb, NOW())
            ON CONFLICT (chat_id) DO UPDATE SET
              prefix = EXCLUDED.prefix,
              muted = EXCLUDED.muted,
              mood = EXCLUDED.mood,
              history = EXCLUDED.history,
              updated_at = NOW()
          `,
          [
            chatId,
            chat.prefix,
            chat.muted,
            chat.mood,
            JSON.stringify(chat.history || [])
          ]
        )
      }

      for (const [userId, user] of Object.entries(normalized.users)) {
        await client.query(
          `
            INSERT INTO teto_users (user_id, nickname, affection, memories, updated_at)
            VALUES ($1, $2, $3, $4::jsonb, NOW())
            ON CONFLICT (user_id) DO UPDATE SET
              nickname = EXCLUDED.nickname,
              affection = EXCLUDED.affection,
              memories = EXCLUDED.memories,
              updated_at = NOW()
          `,
          [
            userId,
            user.nickname,
            user.affection,
            JSON.stringify(user.memories || [])
          ]
        )
      }

      await client.query('COMMIT')
      return normalized
    } catch (err) {
      await client.query('ROLLBACK')
      throw err
    } finally {
      client.release()
    }
  }

  return saveToExternalFile(normalized)
}

export function getDbInfo(): { driver: 'postgresql' | 'external-json'; target: string } {
  if (hasPostgresConfig()) {
    return {
      driver: 'postgresql',
      target: 'DATABASE_URL'
    }
  }
  return {
    driver: 'external-json',
    target: getExternalDbFilePath()
  }
}
