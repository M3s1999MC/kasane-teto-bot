import fs from 'node:fs'
import path from 'node:path'

export type MoodKey =
  | 'tsundere'
  | 'hambrienta'
  | 'dramatica'
  | 'tranquila'
  | 'energetica'

export interface LoreState {
  scopeKey: string
  mood: MoodKey
  affinity: number
  baguettesShared: number
  updatedAt: string
}

export interface LoreStorePayload {
  mood: MoodKey
  affinity: number
  baguettesShared: number
}

const DATA_DIR = path.resolve(process.cwd(), 'data')
const JSON_FILE = path.join(DATA_DIR, 'teto_lore.json')

const VALID_MOODS: MoodKey[] = [
  'tsundere',
  'hambrienta',
  'dramatica',
  'tranquila',
  'energetica'
]

let tableReady = false

function makeScopeKey(chatId: string, senderId: string): string {
  return `${chatId}::${senderId || 'anon'}`
}

export function normalizeMood(input: string): MoodKey | null {
  const clean = input
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')

  if (!clean) return null
  if (VALID_MOODS.includes(clean as MoodKey)) {
    return clean as MoodKey
  }
  if (clean.includes('tsun') || clean.includes('genio') || clean.includes('orgull')) {
    return 'tsundere'
  }
  if (clean.includes('pan') || clean.includes('baguette') || clean.includes('hambr')) {
    return 'hambrienta'
  }
  if (clean.includes('dram') || clean.includes('teatr') || clean.includes('tragic')) {
    return 'dramatica'
  }
  if (clean.includes('tranq') || clean.includes('calm') || clean.includes('paz')) {
    return 'tranquila'
  }
  if (clean.includes('energ') || clean.includes('anim') || clean.includes('hiper')) {
    return 'energetica'
  }
  return null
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
      CREATE TABLE IF NOT EXISTS teto_lore_state (
        scope_key TEXT PRIMARY KEY,
        mood TEXT NOT NULL DEFAULT 'tsundere',
        affinity INTEGER NOT NULL DEFAULT 25,
        baguettes_shared INTEGER NOT NULL DEFAULT 0,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `)
    tableReady = true
    return true
  } catch {
    return false
  }
}

async function readJsonStore(): Promise<Record<string, LoreState>> {
  try {
    if (!fs.existsSync(JSON_FILE)) return {}
    const raw = await fs.promises.readFile(JSON_FILE, 'utf8')
    const parsed = JSON.parse(raw) as Record<string, LoreState>
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

async function writeJsonStore(data: Record<string, LoreState>): Promise<void> {
  await fs.promises.mkdir(DATA_DIR, { recursive: true })
  await fs.promises.writeFile(JSON_FILE, JSON.stringify(data, null, 2), 'utf8')
}

function clampAffinity(val: number): number {
  return Math.max(0, Math.min(100, Math.round(val)))
}

export async function getLoreState(
  chatId: string,
  senderId: string
): Promise<LoreState> {
  const scopeKey = makeScopeKey(chatId, senderId)
  const pool = await getPgPool()

  if (pool && (await ensurePgTable(pool))) {
    const res = await pool.query(
      `SELECT scope_key, mood, affinity, baguettes_shared, updated_at FROM teto_lore_state WHERE scope_key = $1`,
      [scopeKey]
    )
    if (res.rows[0]) {
      const r = res.rows[0]
      return {
        scopeKey: String(r.scope_key),
        mood: (normalizeMood(String(r.mood || '')) || 'tsundere'),
        affinity: clampAffinity(Number(r.affinity ?? 25)),
        baguettesShared: Math.max(0, Number(r.baguettes_shared ?? 0)),
        updatedAt: String(r.updated_at || new Date().toISOString())
      }
    }
  }

  const store = await readJsonStore()
  if (store[scopeKey]) {
    return store[scopeKey]
  }

  return {
    scopeKey,
    mood: 'tsundere',
    affinity: 25,
    baguettesShared: 0,
    updatedAt: new Date().toISOString()
  }
}

export async function saveLoreState(
  chatId: string,
  senderId: string,
  patch: Partial<LoreStorePayload>
): Promise<LoreState> {
  const current = await getLoreState(chatId, senderId)
  const next: LoreState = {
    scopeKey: current.scopeKey,
    mood: patch.mood ?? current.mood,
    affinity:
      patch.affinity !== undefined
        ? clampAffinity(patch.affinity)
        : current.affinity,
    baguettesShared:
      patch.baguettesShared !== undefined
        ? Math.max(0, Math.round(patch.baguettesShared))
        : current.baguettesShared,
    updatedAt: new Date().toISOString()
  }

  const pool = await getPgPool()
  if (pool && (await ensurePgTable(pool))) {
    await pool.query(
      `
      INSERT INTO teto_lore_state (scope_key, mood, affinity, baguettes_shared, updated_at)
      VALUES ($1, $2, $3, $4, NOW())
      ON CONFLICT (scope_key) DO UPDATE SET
        mood = EXCLUDED.mood,
        affinity = EXCLUDED.affinity,
        baguettes_shared = EXCLUDED.baguettes_shared,
        updated_at = NOW()
      `,
      [next.scopeKey, next.mood, next.affinity, next.baguettesShared]
    )
    return next
  }

  const store = await readJsonStore()
  store[next.scopeKey] = next
  await writeJsonStore(store)
  return next
}
