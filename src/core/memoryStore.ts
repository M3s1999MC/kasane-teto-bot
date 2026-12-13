import fs from 'node:fs'
import path from 'node:path'

export interface MemoryItem {
  id: number
  scopeKey: string
  content: string
  createdAt: string
}

const DATA_DIR = path.resolve(process.cwd(), 'data')
const JSON_FILE = path.join(DATA_DIR, 'teto_memories.json')

let tableReady = false

function makeScopeKey(chatId: string, senderId: string): string {
  return `${chatId}::${senderId || 'anon'}`
}

async function getPgPool(): Promise<{
  query: (sql: string, params?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }>
} | null> {
  try {
    const dynamicImport = new Function('specifier', 'return import(specifier)') as (
      specifier: string
    ) => Promise<Record<string, unknown>>
    const dbMod = await dynamicImport('./db.js')
    const pool = (dbMod.pool || dbMod.default || dbMod.db) as
      | {
          query?: (
            sql: string,
            params?: unknown[]
          ) => Promise<{ rows: Record<string, unknown>[] }>
        }
      | undefined
    if (pool && typeof pool.query === 'function') {
      return pool as {
        query: (sql: string, params?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }>
      }
    }
    return null
  } catch {
    return null
  }
}

async function ensurePgTable(pool: {
  query: (sql: string, params?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }>
}): Promise<boolean> {
  if (tableReady) return true
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS teto_memories (
        id SERIAL PRIMARY KEY,
        scope_key TEXT NOT NULL,
        content TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `)
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_teto_memories_scope ON teto_memories (scope_key)
    `)
    tableReady = true
    return true
  } catch {
    return false
  }
}

async function readJsonStore(): Promise<Record<string, MemoryItem[]>> {
  try {
    if (!fs.existsSync(JSON_FILE)) return {}
    const raw = await fs.promises.readFile(JSON_FILE, 'utf8')
    const parsed = JSON.parse(raw) as Record<string, MemoryItem[]>
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

async function writeJsonStore(data: Record<string, MemoryItem[]>): Promise<void> {
  await fs.promises.mkdir(DATA_DIR, { recursive: true })
  await fs.promises.writeFile(JSON_FILE, JSON.stringify(data, null, 2), 'utf8')
}

export async function addMemory(
  chatId: string,
  senderId: string,
  content: string
): Promise<MemoryItem> {
  const scopeKey = makeScopeKey(chatId, senderId)
  const clean = content.trim()
  const pool = await getPgPool()

  if (pool && (await ensurePgTable(pool))) {
    const res = await pool.query(
      `INSERT INTO teto_memories (scope_key, content) VALUES ($1, $2) RETURNING id, scope_key, content, created_at`,
      [scopeKey, clean]
    )
    const row = res.rows[0]
    return {
      id: Number(row.id),
      scopeKey: String(row.scope_key),
      content: String(row.content),
      createdAt: String(row.created_at)
    }
  }

  const store = await readJsonStore()
  const list = store[scopeKey] || []
  const nextId = list.reduce((max, item) => Math.max(max, item.id), 0) + 1
  const item: MemoryItem = {
    id: nextId,
    scopeKey,
    content: clean,
    createdAt: new Date().toISOString()
  }
  list.push(item)
  store[scopeKey] = list
  await writeJsonStore(store)
  return item
}

export async function listMemories(
  chatId: string,
  senderId: string
): Promise<MemoryItem[]> {
  const scopeKey = makeScopeKey(chatId, senderId)
  const pool = await getPgPool()

  if (pool && (await ensurePgTable(pool))) {
    const res = await pool.query(
      `SELECT id, scope_key, content, created_at FROM teto_memories WHERE scope_key = $1 ORDER BY id ASC`,
      [scopeKey]
    )
    return res.rows.map((row) => ({
      id: Number(row.id),
      scopeKey: String(row.scope_key),
      content: String(row.content),
      createdAt: String(row.created_at)
    }))
  }

  const store = await readJsonStore()
  return store[scopeKey] || []
}

export async function deleteMemory(
  chatId: string,
  senderId: string,
  selector: string
): Promise<MemoryItem | null> {
  const scopeKey = makeScopeKey(chatId, senderId)
  const trimmed = selector.trim()
  const numeric = /^\d+$/.test(trimmed) ? Number(trimmed) : null
  const pool = await getPgPool()

  if (pool && (await ensurePgTable(pool))) {
    const items = await listMemories(chatId, senderId)
    if (items.length === 0) return null

    let target: MemoryItem | undefined
    if (numeric !== null) {
      // Soporta tanto el ID real en DB como el índice visual 1..N si coincide
      target = items.find((m) => m.id === numeric) || items[numeric - 1]
    } else {
      const needle = trimmed.toLowerCase()
      target = items.find((m) => m.content.toLowerCase().includes(needle))
    }

    if (!target) return null
    await pool.query(`DELETE FROM teto_memories WHERE id = $1 AND scope_key = $2`, [
      target.id,
      scopeKey
    ])
    return target
  }

  const store = await readJsonStore()
  const list = store[scopeKey] || []
  if (list.length === 0) return null

  let idx = -1
  if (numeric !== null) {
    idx = list.findIndex((m) => m.id === numeric)
    if (idx === -1 && numeric >= 1 && numeric <= list.length) {
      idx = numeric - 1
    }
  } else {
    const needle = trimmed.toLowerCase()
    idx = list.findIndex((m) => m.content.toLowerCase().includes(needle))
  }

  if (idx === -1) return null
  const [removed] = list.splice(idx, 1)
  store[scopeKey] = list
  await writeJsonStore(store)
  return removed
}

export async function clearRecentThread(
  chatId: string,
  senderId: string
): Promise<number> {
  let clearedCount = 0

  // Intenta limpiar historial de conversación si existe un módulo de historial/chat en src/core
  const candidateModules = ['./history.js', './chatHistory.js', './threadStore.js', './gemini.js']
  for (const modPath of candidateModules) {
    try {
      const mod = (await import(modPath)) as Record<string, unknown>
      const clearFn =
        (mod.clearThread ||
          mod.clearHistory ||
          mod.resetHistory ||
          mod.clearConversation) as
          | ((cId: string, uId?: string) => Promise<number | void> | number | void)
          | undefined
      if (typeof clearFn === 'function') {
        const res = await clearFn(chatId, senderId)
        if (typeof res === 'number') clearedCount += res
      }
    } catch {
      // Ignorar módulos inexistentes
    }
  }

  return clearedCount
}
