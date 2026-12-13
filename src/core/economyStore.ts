import fs from 'node:fs'
import path from 'node:path'

export interface EconomyAccount {
  scopeKey: string
  balance: number
  bank: number
  lastDailyAt: string | null
  updatedAt: string
}

const DATA_DIR = path.resolve(process.cwd(), 'data')
const JSON_FILE = path.join(DATA_DIR, 'teto_economy.json')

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
      CREATE TABLE IF NOT EXISTS teto_economy (
        scope_key TEXT PRIMARY KEY,
        balance BIGINT NOT NULL DEFAULT 50,
        bank BIGINT NOT NULL DEFAULT 0,
        last_daily_at TIMESTAMPTZ,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `)
    tableReady = true
    return true
  } catch {
    return false
  }
}

async function readJsonStore(): Promise<Record<string, EconomyAccount>> {
  try {
    if (!fs.existsSync(JSON_FILE)) return {}
    const raw = await fs.promises.readFile(JSON_FILE, 'utf8')
    const parsed = JSON.parse(raw) as Record<string, EconomyAccount>
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

async function writeJsonStore(data: Record<string, EconomyAccount>): Promise<void> {
  await fs.promises.mkdir(DATA_DIR, { recursive: true })
  await fs.promises.writeFile(JSON_FILE, JSON.stringify(data, null, 2), 'utf8')
}

export async function getAccount(
  chatId: string,
  senderId: string
): Promise<EconomyAccount> {
  const scopeKey = makeScopeKey(chatId, senderId)
  const pool = await getPgPool()

  if (pool && (await ensurePgTable(pool))) {
    const res = await pool.query(
      `SELECT scope_key, balance, bank, last_daily_at, updated_at FROM teto_economy WHERE scope_key = $1`,
      [scopeKey]
    )
    if (res.rows[0]) {
      const r = res.rows[0]
      return {
        scopeKey: String(r.scope_key),
        balance: Math.max(0, Number(r.balance ?? 50)),
        bank: Math.max(0, Number(r.bank ?? 0)),
        lastDailyAt: r.last_daily_at ? String(r.last_daily_at) : null,
        updatedAt: String(r.updated_at || new Date().toISOString())
      }
    }
  }

  const store = await readJsonStore()
  if (store[scopeKey]) {
    return store[scopeKey]
  }

  const fresh: EconomyAccount = {
    scopeKey,
    balance: 50,
    bank: 0,
    lastDailyAt: null,
    updatedAt: new Date().toISOString()
  }
  store[scopeKey] = fresh
  await writeJsonStore(store)
  return fresh
}

export async function saveAccount(account: EconomyAccount): Promise<EconomyAccount> {
  const updated: EconomyAccount = {
    ...account,
    balance: Math.max(0, Math.round(account.balance)),
    bank: Math.max(0, Math.round(account.bank)),
    updatedAt: new Date().toISOString()
  }

  const pool = await getPgPool()
  if (pool && (await ensurePgTable(pool))) {
    await pool.query(
      `
      INSERT INTO teto_economy (scope_key, balance, bank, last_daily_at, updated_at)
      VALUES ($1, $2, $3, $4, NOW())
      ON CONFLICT (scope_key) DO UPDATE SET
        balance = EXCLUDED.balance,
        bank = EXCLUDED.bank,
        last_daily_at = EXCLUDED.last_daily_at,
        updated_at = NOW()
      `,
      [
        updated.scopeKey,
        updated.balance,
        updated.bank,
        updated.lastDailyAt
      ]
    )
    return updated
  }

  const store = await readJsonStore()
  store[updated.scopeKey] = updated
  await writeJsonStore(store)
  return updated
}

export async function listTopAccounts(
  chatId: string,
  limit = 10
): Promise<EconomyAccount[]> {
  const pool = await getPgPool()
  if (pool && (await ensurePgTable(pool))) {
    const prefixLike = `${chatId}::%`
    const res = await pool.query(
      `
      SELECT scope_key, balance, bank, last_daily_at, updated_at
      FROM teto_economy
      WHERE scope_key LIKE $1
      ORDER BY (balance + bank) DESC
      LIMIT $2
      `,
      [prefixLike, limit]
    )
    return res.rows.map((r) => ({
      scopeKey: String(r.scope_key),
      balance: Math.max(0, Number(r.balance ?? 0)),
      bank: Math.max(0, Number(r.bank ?? 0)),
      lastDailyAt: r.last_daily_at ? String(r.last_daily_at) : null,
      updatedAt: String(r.updated_at || new Date().toISOString())
    }))
  }

  const store = await readJsonStore()
  const prefix = `${chatId}::`
  return Object.values(store)
    .filter((acc) => acc.scopeKey.startsWith(prefix))
    .sort((a, b) => b.balance + b.bank - (a.balance + a.bank))
    .slice(0, limit)
}
