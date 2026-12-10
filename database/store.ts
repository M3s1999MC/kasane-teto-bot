import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
  BufferJSON,
  initAuthCreds,
  proto
} from '@whiskeysockets/baileys'
import type {
  AuthenticationCreds,
  AuthenticationState,
  SignalDataSet,
  SignalDataTypeMap
} from '@whiskeysockets/baileys'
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

interface AuthStoreData {
  creds: AuthenticationCreds
  keys: Record<string, Record<string, unknown>>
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

function getExternalAuthFilePath(): string {
  const dbFile = getExternalDbFilePath()
  return path.join(path.dirname(dbFile), 'teto_auth_state.json')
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

    CREATE TABLE IF NOT EXISTS teto_auth_state (
      auth_key TEXT PRIMARY KEY,
      payload TEXT NOT NULL,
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

function serializeAuthValue(value: unknown): string {
  return JSON.stringify(value, BufferJSON.replacer)
}

function deserializeAuthValue<T>(raw: string): T {
  return JSON.parse(raw, BufferJSON.reviver) as T
}

/**
 * Único punto donde un valor sin tipar (leído de PostgreSQL o del JSON externo)
 * se convierte a SignalDataTypeMap[T]. Evita TS2352 porque el cast parte de
 * `unknown` y la comparación `type === ...` no estrecha el genérico T.
 */
function reviveSignalValue<T extends keyof SignalDataTypeMap>(
  type: T,
  value: unknown
): SignalDataTypeMap[T] {
  if (type === 'app-state-sync-key' && value && typeof value === 'object') {
    return proto.Message.AppStateSyncKeyData.fromObject(
      value as Record<string, unknown>
    ) as unknown as SignalDataTypeMap[T]
  }
  return value as SignalDataTypeMap[T]
}

function loadExternalAuthStore(): AuthStoreData {
  const authFile = getExternalAuthFilePath()
  const authDir = path.dirname(authFile)
  if (!fs.existsSync(authDir)) {
    fs.mkdirSync(authDir, { recursive: true })
  }

  if (fs.existsSync(authFile)) {
    try {
      const content = fs.readFileSync(authFile, 'utf8')
      const parsed = deserializeAuthValue<Partial<AuthStoreData>>(content)
      return {
        creds: parsed?.creds ? (parsed.creds as AuthenticationCreds) : initAuthCreds(),
        keys: parsed?.keys && typeof parsed.keys === 'object' ? parsed.keys : {}
      }
    } catch (err) {
      console.error('Error leyendo sesión externa, iniciando nueva:', (err as Error)?.message || err)
    }
  }

  return {
    creds: initAuthCreds(),
    keys: {}
  }
}

function saveExternalAuthStore(storeData: AuthStoreData): void {
  const authFile = getExternalAuthFilePath()
  const authDir = path.dirname(authFile)
  const tempFile = `${authFile}.${process.pid}.tmp`
  if (!fs.existsSync(authDir)) {
    fs.mkdirSync(authDir, { recursive: true })
  }
  fs.writeFileSync(tempFile, serializeAuthValue(storeData), 'utf8')
  fs.renameSync(tempFile, authFile)
}

async function pgGetAuthEntry(key: string): Promise<string | null> {
  const pool = getPgPool()
  if (!pool) return null
  await ensurePgSchema(pool)
  const res = await pool.query(
    'SELECT payload FROM teto_auth_state WHERE auth_key = $1 LIMIT 1',
    [key]
  )
  return res.rows[0]?.payload ? String(res.rows[0].payload) : null
}

/** Lee varias entradas en una sola consulta (útil cuando Baileys pide muchos ids). */
async function pgGetAuthEntries(keys: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>()
  const pool = getPgPool()
  if (!pool || keys.length === 0) return out
  await ensurePgSchema(pool)
  const res = await pool.query(
    'SELECT auth_key, payload FROM teto_auth_state WHERE auth_key = ANY($1::text[])',
    [keys]
  )
  for (const row of res.rows) {
    out.set(String(row.auth_key), String(row.payload))
  }
  return out
}

async function pgSetAuthEntry(key: string, value: unknown): Promise<void> {
  const pool = getPgPool()
  if (!pool) return
  await ensurePgSchema(pool)
  const payload = serializeAuthValue(value)
  await pool.query(
    `
      INSERT INTO teto_auth_state (auth_key, payload, updated_at)
      VALUES ($1, $2, NOW())
      ON CONFLICT (auth_key) DO UPDATE SET
        payload = EXCLUDED.payload,
        updated_at = NOW()
    `,
    [key, payload]
  )
}

/** Aplica todas las altas y bajas de un `keys.set` en una sola transacción. */
async function pgApplyAuthChanges(
  upserts: Array<[string, unknown]>,
  deletes: string[]
): Promise<void> {
  const pool = getPgPool()
  if (!pool || (upserts.length === 0 && deletes.length === 0)) return
  await ensurePgSchema(pool)

  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    if (upserts.length > 0) {
      await client.query(
        `
          INSERT INTO teto_auth_state (auth_key, payload, updated_at)
          SELECT k, p, NOW() FROM unnest($1::text[], $2::text[]) AS t(k, p)
          ON CONFLICT (auth_key) DO UPDATE SET
            payload = EXCLUDED.payload,
            updated_at = NOW()
        `,
        [upserts.map(([k]) => k), upserts.map(([, v]) => serializeAuthValue(v))]
      )
    }
    if (deletes.length > 0) {
      await client.query('DELETE FROM teto_auth_state WHERE auth_key = ANY($1::text[])', [deletes])
    }
    await client.query('COMMIT')
  } catch (err) {
    await client.query('ROLLBACK')
    throw err
  } finally {
    client.release()
  }
}

export async function useStoreAuthState(): Promise<{
  state: AuthenticationState
  saveCreds: () => Promise<void>
  /** Resuelve cuando ya se escribieron todas las credenciales pendientes. */
  flushCreds: () => Promise<void>
  clearAuthState: () => Promise<void>
}> {
  let creds: AuthenticationCreds
  let externalCache: AuthStoreData | null = null

  if (hasPostgresConfig()) {
    const rawCreds = await pgGetAuthEntry('creds')
    creds = rawCreds
      ? deserializeAuthValue<AuthenticationCreds>(rawCreds)
      : initAuthCreds()
  } else {
    externalCache = loadExternalAuthStore()
    creds = externalCache.creds
  }

  console.log(
    creds.me?.id
      ? `[auth] Sesión cargada (${creds.me.id})`
      : '[auth] Sin sesión previa: se pedirá emparejamiento'
  )

  const writeCreds = async (): Promise<void> => {
    if (hasPostgresConfig()) {
      await pgSetAuthEntry('creds', creds)
      return
    }
    const current = externalCache || loadExternalAuthStore()
    current.creds = creds
    externalCache = current
    saveExternalAuthStore(current)
  }

  // Las escrituras van en cola: se ejecutan una tras otra y en orden, así una
  // versión vieja de las credenciales nunca pisa a una más nueva.
  let credsQueue: Promise<void> = Promise.resolve()
  const saveCreds = (): Promise<void> => {
    credsQueue = credsQueue.then(writeCreds).catch(err => {
      console.error('[auth] Error guardando credenciales:', (err as Error)?.message || err)
    })
    return credsQueue
  }
  const flushCreds = (): Promise<void> => credsQueue

  const clearAuthState = async (): Promise<void> => {
    console.warn('[auth] Borrando el estado de autenticación guardado.')
    if (hasPostgresConfig()) {
      const pool = getPgPool()
      if (pool) {
        await ensurePgSchema(pool)
        await pool.query('DELETE FROM teto_auth_state')
      }
      return
    }
    const authFile = getExternalAuthFilePath()
    if (fs.existsSync(authFile)) {
      fs.unlinkSync(authFile)
    }
    externalCache = { creds: initAuthCreds(), keys: {} }
  }

  const state: AuthenticationState = {
    creds,
    keys: {
      get: async <T extends keyof SignalDataTypeMap>(
        type: T,
        ids: string[]
      ): Promise<{ [id: string]: SignalDataTypeMap[T] }> => {
        const result: { [id: string]: SignalDataTypeMap[T] } = {}

        if (hasPostgresConfig()) {
          const prefix = `key:${String(type)}:`
          const rows = await pgGetAuthEntries(ids.map(id => `${prefix}${id}`))
          for (const id of ids) {
            const raw = rows.get(`${prefix}${id}`)
            if (raw) {
              result[id] = reviveSignalValue(type, deserializeAuthValue<unknown>(raw))
            }
          }
          return result
        }

        const current = externalCache || loadExternalAuthStore()
        const bucket = current.keys[String(type)] || {}
        for (const id of ids) {
          const item = bucket[id]
          if (item !== undefined && item !== null) {
            result[id] = reviveSignalValue(type, item)
          }
        }
        return result
      },

      set: async (data: SignalDataSet): Promise<void> => {
        if (hasPostgresConfig()) {
          const upserts: Array<[string, unknown]> = []
          const deletes: string[] = []
          for (const [category, entries] of Object.entries(data)) {
            if (!entries) continue
            for (const [id, value] of Object.entries(entries)) {
              const entryKey = `key:${category}:${id}`
              if (value === null || value === undefined) {
                deletes.push(entryKey)
              } else {
                upserts.push([entryKey, value])
              }
            }
          }
          await pgApplyAuthChanges(upserts, deletes)
          return
        }

        const current = externalCache || loadExternalAuthStore()
        for (const [category, entries] of Object.entries(data)) {
          if (!entries) continue
          if (!current.keys[category]) {
            current.keys[category] = {}
          }
          for (const [id, value] of Object.entries(entries)) {
            if (value === null || value === undefined) {
              delete current.keys[category][id]
            } else {
              current.keys[category][id] = value
            }
          }
        }
        externalCache = current
        saveExternalAuthStore(current)
      }
    }
  }

  return {
    state,
    saveCreds,
    flushCreds,
    clearAuthState
  }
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
