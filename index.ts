import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { timingSafeEqual } from 'node:crypto'
import { fileURLToPath, pathToFileURL } from 'node:url'
import makeWASocket, {
  DisconnectReason,
  fetchLatestBaileysVersion
} from '@whiskeysockets/baileys'
import type { WASocket, proto } from '@whiskeysockets/baileys'
import pino from 'pino'
import {
  getDbInfo,
  getOrCreateChat,
  getOrCreateUser,
  loadDb,
  saveDb,
  useStoreAuthState
} from './database/tetoDb.js'
import { getChatPrefix } from './src/core/prefix.js'
import type { BotCommand, DbState } from './src/types/teto.js'

const COMMANDS: BotCommand[] = []
const WEB_PORT = Number(process.env.PAIRING_PORT || process.env.PORT || 3000)
/** Si está definido, el panel de emparejamiento exige ?token=... */
const PAIRING_TOKEN = (process.env.PAIRING_TOKEN || '').trim()
/** Mensajes más viejos que esto (segundos) se ignoran, p. ej. el backlog tras reconectar. */
const MAX_MESSAGE_AGE_S = Number(process.env.MAX_MESSAGE_AGE_S || 120)
/** URL opcional (p. ej. https://tu-app.onrender.com/healthz) para hacer ping periódico. */
const KEEPALIVE_URL = (
  process.env.KEEPALIVE_URL ||
  (process.env.RENDER_EXTERNAL_URL ? `${process.env.RENDER_EXTERNAL_URL.replace(/\/+$/, '')}/healthz` : '')
).trim()
const KEEPALIVE_INTERVAL_MS = Number(process.env.KEEPALIVE_INTERVAL_MS || 5 * 60_000)

interface PairingState {
  status: 'starting' | 'waiting_auth' | 'connected' | 'reconnecting'
  qrText: string | null
  pairingCode: string | null
  pairingPhone: string | null
  lastUpdated: string
  errorMessage: string | null
}

let activeSocket: WASocket | null = null
let httpServerStarted = false
let dbStore: DbState | null = null
let reconnectTimer: NodeJS.Timeout | null = null
let keepAliveTimer: NodeJS.Timeout | null = null
let reconnectAttempts = 0

// Guarda IDs de mensajes enviados por el bot para evitar bucles cuando fromMe es true.
const recentBotMessageIds = new Set<string>()

const pairingState: PairingState = {
  status: 'starting',
  qrText: null,
  pairingCode: null,
  pairingPhone: null,
  lastUpdated: new Date().toISOString(),
  errorMessage: null
}

// --- Cargador automático de comandos --------------------------------------------

function isBotCommand(value: unknown): value is BotCommand {
  if (!value || typeof value !== 'object') return false
  const cmd = value as Partial<BotCommand>
  return (
    typeof cmd.name === 'string' &&
    cmd.name.trim().length > 0 &&
    Array.isArray(cmd.aliases) &&
    typeof cmd.execute === 'function'
  )
}

function collectCommandFiles(dirPath: string): string[] {
  if (!fs.existsSync(dirPath)) return []
  const entries = fs.readdirSync(dirPath, { withFileTypes: true })
  const files: string[] = []

  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name)
    if (entry.isDirectory()) {
      files.push(...collectCommandFiles(fullPath))
      continue
    }

    const isCommandFile =
      (entry.name.endsWith('.ts') || entry.name.endsWith('.js')) &&
      !entry.name.endsWith('.d.ts') &&
      !entry.name.endsWith('.test.ts') &&
      !entry.name.endsWith('.test.js')

    if (isCommandFile) {
      files.push(fullPath)
    }
  }

  return files.sort()
}

async function loadCommandsFromDir(): Promise<void> {
  const currentFile = fileURLToPath(import.meta.url)
  const currentDir = path.dirname(currentFile)

  const candidates = [
    path.join(currentDir, 'commands'),
    path.join(process.cwd(), 'commands'),
    path.join(process.cwd(), 'dist', 'commands')
  ]

  const targetDir = candidates.find(dir => fs.existsSync(dir))
  if (!targetDir) {
    console.warn('[commands] No se encontró carpeta de comandos.')
    COMMANDS.length = 0
    return
  }

  const files = collectCommandFiles(targetDir)
  const loaded: BotCommand[] = []
  const seenNames = new Set<string>()

  for (const filePath of files) {
    const mod = (await import(pathToFileURL(filePath).href)) as Record<string, unknown>
    for (const exported of Object.values(mod)) {
      if (!isBotCommand(exported)) continue
      const key = exported.name.trim().toLowerCase()
      if (seenNames.has(key)) continue
      seenNames.add(key)
      loaded.push(exported)
    }
  }

  COMMANDS.length = 0
  COMMANDS.push(...loaded)
  console.log(`[commands] Cargados ${COMMANDS.length} comandos desde ${targetDir}`)
}

// Filtra el error ruidoso de Baileys al reintentar envíos fallidos tras hibernación/sesión LID.
function installBaileysLogFilter(): void {
  const origStdoutWrite = process.stdout.write.bind(process.stdout)
  const origStderrWrite = process.stderr.write.bind(process.stderr)

  const shouldSuppress = (chunk: unknown): boolean => {
    const str =
      typeof chunk === 'string'
        ? chunk
        : Buffer.isBuffer(chunk)
          ? chunk.toString('utf8')
          : ''
    return str.includes('"error in sending message again"') && str.includes('not-acceptable')
  }

  process.stdout.write = ((chunk: unknown, ...args: unknown[]) => {
    if (shouldSuppress(chunk)) return true
    return (origStdoutWrite as (...a: unknown[]) => boolean)(chunk, ...args)
  }) as typeof process.stdout.write

  process.stderr.write = ((chunk: unknown, ...args: unknown[]) => {
    if (shouldSuppress(chunk)) return true
    return (origStderrWrite as (...a: unknown[]) => boolean)(chunk, ...args)
  }) as typeof process.stderr.write
}

installBaileysLogFilter()

// Red de seguridad: un error suelto ya no tumba el proceso.
process.on('unhandledRejection', reason => {
  console.error('[unhandledRejection]', reason)
})
process.on('uncaughtException', err => {
  console.error('[uncaughtException]', err)
})

function touchPairingState(patch: Partial<PairingState>): void {
  Object.assign(pairingState, patch, {
    lastUpdated: new Date().toISOString()
  })
}

function trackBotSentMessage(sent: unknown): void {
  const id = (sent as { key?: { id?: string | null } } | undefined)?.key?.id
  if (!id) return
  recentBotMessageIds.add(id)
  setTimeout(() => {
    recentBotMessageIds.delete(id)
  }, 30_000)
}

function extractMessageText(msg: proto.IWebMessageInfo): string {
  const m = msg.message
  if (!m) return ''
  return (
    m.conversation ||
    m.extendedTextMessage?.text ||
    m.imageMessage?.caption ||
    m.videoMessage?.caption ||
    ''
  ).trim()
}

function getContextInfo(msg: proto.IWebMessageInfo): proto.IContextInfo | null | undefined {
  const m = msg.message
  return (
    m?.extendedTextMessage?.contextInfo ||
    m?.imageMessage?.contextInfo ||
    m?.videoMessage?.contextInfo ||
    m?.audioMessage?.contextInfo ||
    m?.documentMessage?.contextInfo ||
    m?.stickerMessage?.contextInfo
  )
}

function messageAgeSeconds(msg: proto.IWebMessageInfo): number {
  const ts = Number(String(msg.messageTimestamp ?? 0))
  if (!Number.isFinite(ts) || ts <= 0) return 0
  return Date.now() / 1000 - ts
}

function findCommand(name: string): BotCommand | undefined {
  const clean = name.toLowerCase().trim()
  return COMMANDS.find(
    cmd =>
      cmd.name.toLowerCase() === clean ||
      (cmd.aliases || []).some(a => a.toLowerCase() === clean)
  )
}

function normalizePhoneNumber(raw: string): string {
  return String(raw || '').replace(/\D/g, '')
}

function getParticipantJid(msg: proto.IWebMessageInfo): string {
  const key = msg.key as (proto.IMessageKey & { participantAlt?: string }) | undefined
  const ctx = getContextInfo(msg) as (proto.IContextInfo & { participantAlt?: string }) | null | undefined
  return (
    key?.participant ||
    key?.participantAlt ||
    ctx?.participant ||
    ctx?.participantAlt ||
    key?.remoteJid ||
    ''
  )
}

// --- Panel de emparejamiento y Keep-Alive ---------------------------------------

function tokensMatch(provided: string, expected: string): boolean {
  const a = Buffer.from(provided)
  const b = Buffer.from(expected)
  return a.length === b.length && timingSafeEqual(a, b)
}

function isAuthorized(req: http.IncomingMessage, url: URL): boolean {
  if (!PAIRING_TOKEN) return true
  const header = req.headers['x-pairing-token']
  const provided = url.searchParams.get('token') || (typeof header === 'string' ? header : '')
  return tokensMatch(provided, PAIRING_TOKEN)
}

function sendJson(res: http.ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
  res.end(JSON.stringify(body))
}

function startKeepAlivePinger(): void {
  if (!KEEPALIVE_URL || keepAliveTimer) return

  const pingOnce = async () => {
    try {
      const res = await fetch(KEEPALIVE_URL, {
        method: 'GET',
        signal: AbortSignal.timeout(10_000)
      })
      if (!res.ok) {
        console.warn(`[keepalive] ${KEEPALIVE_URL} respondió con status ${res.status}`)
      }
    } catch (err) {
      console.warn('[keepalive] Error en ping:', (err as Error)?.message || err)
    }
  }

  keepAliveTimer = setInterval(pingOnce, Math.max(60_000, KEEPALIVE_INTERVAL_MS))
  keepAliveTimer.unref?.()
}

function renderPairingHtml(): string {
  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Kasane Teto · Emparejamiento WhatsApp</title>
  <style>
    :root {
      --bg: #140c12;
      --card: #21131d;
      --accent: #e11d48;
      --accent-soft: #fda4af;
      --text: #fff1f2;
      --muted: #d4b2bc;
      --border: #472538;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
      background: radial-gradient(circle at top, #2c1423, var(--bg) 70%);
      color: var(--text);
      display: grid;
      place-items: center;
      padding: 20px;
    }
    .panel {
      width: 100%;
      max-width: 520px;
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 18px;
      padding: 24px;
      box-shadow: 0 18px 45px rgba(0, 0, 0, 0.45);
    }
    h1 {
      margin: 0 0 6px;
      font-size: 1.45rem;
    }
    .sub {
      margin: 0 0 18px;
      color: var(--muted);
      font-size: 0.92rem;
    }
    .status-box {
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: rgba(255, 255, 255, 0.04);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 12px 14px;
      margin-bottom: 18px;
      font-size: 0.9rem;
    }
    .badge {
      padding: 4px 10px;
      border-radius: 999px;
      background: rgba(225, 29, 72, 0.22);
      color: var(--accent-soft);
      font-weight: 600;
      font-size: 0.8rem;
    }
    .card-box {
      background: rgba(0, 0, 0, 0.22);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 16px;
      margin-bottom: 16px;
    }
    .card-box h2 {
      margin: 0 0 10px;
      font-size: 1.05rem;
    }
    .qr-wrap {
      display: grid;
      place-items: center;
      min-height: 220px;
      background: #ffffff;
      border-radius: 12px;
      padding: 14px;
      color: #111827;
      word-break: break-all;
    }
    .row {
      display: flex;
      gap: 10px;
      margin-top: 8px;
    }
    input {
      flex: 1;
      padding: 10px 12px;
      border-radius: 10px;
      border: 1px solid var(--border);
      background: #140c12;
      color: var(--text);
      font-size: 0.95rem;
    }
    button {
      padding: 10px 16px;
      border: none;
      border-radius: 10px;
      background: var(--accent);
      color: #fff;
      font-weight: 600;
      cursor: pointer;
    }
    button:hover { opacity: 0.92; }
    .code-display {
      margin-top: 12px;
      font-size: 1.5rem;
      letter-spacing: 0.22em;
      text-align: center;
      font-weight: 700;
      color: var(--accent-soft);
      min-height: 36px;
    }
    .hint {
      color: var(--muted);
      font-size: 0.82rem;
      margin-top: 8px;
    }
    .err {
      color: #fda4af;
      font-size: 0.85rem;
      margin-top: 8px;
    }
  </style>
</head>
<body>
  <main class="panel">
    <h1>🌀🥖 Kasane Teto · Emparejamiento</h1>
    <p class="sub">Vincula la sesión de WhatsApp por código QR o por código de 8 dígitos.</p>

    <div class="status-box">
      <span>Estado: <strong id="statusText">Cargando...</strong></span>
      <span class="badge" id="updatedText">--:--:--</span>
    </div>

    <section class="card-box">
      <h2>1. Emparejar por código QR</h2>
      <div class="qr-wrap" id="qrBox">Esperando QR...</div>
      <p class="hint">Abre WhatsApp &gt; Dispositivos vinculados &gt; Vincular un dispositivo.</p>
    </section>

    <section class="card-box">
      <h2>2. Emparejar por código de 8 dígitos</h2>
      <form class="row" id="codeForm">
        <input
          id="phoneInput"
          type="tel"
          placeholder="Ej: 573001234567 (código país + número)"
          required
        />
        <button type="submit">Pedir código</button>
      </form>
      <div class="code-display" id="codeBox">---- ----</div>
      <p class="hint">Sin signo <code>+</code>, espacios ni guiones.</p>
      <div class="err" id="errBox"></div>
    </section>
  </main>

  <script src="https://cdn.jsdelivr.net/npm/qrcode@1.5.4/build/qrcode.min.js"></script>
  <script>
    const statusText = document.getElementById('statusText')
    const updatedText = document.getElementById('updatedText')
    const qrBox = document.getElementById('qrBox')
    const codeForm = document.getElementById('codeForm')
    const phoneInput = document.getElementById('phoneInput')
    const codeBox = document.getElementById('codeBox')
    const errBox = document.getElementById('errBox')

    const TOKEN = new URLSearchParams(location.search).get('token') || ''
    const QS = TOKEN ? '?token=' + encodeURIComponent(TOKEN) : ''

    let lastQrRendered = ''

    async function refreshStatus() {
      try {
        const res = await fetch('/api/status' + QS, { cache: 'no-store' })
        if (res.status === 401) {
          errBox.textContent = 'No autorizado: abre esta página con ?token=TU_TOKEN'
          return
        }
        const data = await res.json()

        statusText.textContent = data.status || 'desconocido'
        updatedText.textContent = new Date(data.lastUpdated).toLocaleTimeString()
        errBox.textContent = data.errorMessage || ''

        if (data.pairingCode) {
          codeBox.textContent = data.pairingCode
        } else if (data.status === 'connected') {
          codeBox.textContent = 'CONECTADO'
        }

        if (data.status === 'connected') {
          qrBox.innerHTML = '<div><strong>¡Teto conectada a WhatsApp!</strong></div>'
          lastQrRendered = ''
        } else if (data.qrText && data.qrText !== lastQrRendered) {
          lastQrRendered = data.qrText
          qrBox.innerHTML = ''
          if (window.QRCode && typeof window.QRCode.toCanvas === 'function') {
            const canvas = document.createElement('canvas')
            await window.QRCode.toCanvas(canvas, data.qrText, { width: 210 })
            qrBox.appendChild(canvas)
          } else {
            qrBox.textContent = data.qrText
          }
        } else if (!data.qrText && data.status !== 'connected') {
          qrBox.textContent = 'Esperando código QR...'
        }
      } catch {
        errBox.textContent = 'No se pudo consultar el estado del servidor.'
      }
    }

    codeForm.addEventListener('submit', async (ev) => {
      ev.preventDefault()
      errBox.textContent = ''
      const phone = phoneInput.value.trim()
      if (!phone) return

      codeBox.textContent = 'GENERANDO...'
      try {
        const res = await fetch('/api/pair-code' + QS, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phone })
        })
        const data = await res.json()
        if (!res.ok || !data.ok) {
          codeBox.textContent = '---- ----'
          errBox.textContent = data.error || 'Error solicitando código.'
          return
        }
        codeBox.textContent = data.code
      } catch {
        codeBox.textContent = '---- ----'
        errBox.textContent = 'Error de red al pedir el código de 8 dígitos.'
      }
    })

    refreshStatus()
    setInterval(refreshStatus, 2500)
  </script>
</body>
</html>`
}

function startPairingWebServer(): void {
  if (httpServerStarted) return
  httpServerStarted = true

  if (!PAIRING_TOKEN) {
    console.warn(
      '[panel] PAIRING_TOKEN no está definido: cualquiera con la URL puede ver el QR y vincular el bot. ' +
        'Define PAIRING_TOKEN en Render y abre /?token=TU_TOKEN.'
    )
  }

  const server = http.createServer((req, res) => {
    const method = req.method || 'GET'
    const url = new URL(req.url || '/', 'http://localhost')
    const pathname = url.pathname

    // Sin autenticación, para monitores externos que mantienen el servicio despierto.
    if (method === 'GET' && pathname === '/healthz') {
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' })
      res.end('ok')
      return
    }

    if (!isAuthorized(req, url)) {
      res.writeHead(401, { 'Content-Type': 'text/plain; charset=utf-8' })
      res.end('No autorizado. Abre la página con ?token=TU_TOKEN')
      return
    }

    if (method === 'GET' && (pathname === '/' || pathname.startsWith('/pair'))) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
      res.end(renderPairingHtml())
      return
    }

    if (method === 'GET' && pathname.startsWith('/api/status')) {
      sendJson(res, 200, pairingState)
      return
    }

    if (method === 'POST' && pathname.startsWith('/api/pair-code')) {
      let bodyRaw = ''
      req.on('data', chunk => {
        bodyRaw += String(chunk)
        if (bodyRaw.length > 4096) req.destroy()
      })
      req.on('end', async () => {
        try {
          const parsed = bodyRaw ? (JSON.parse(bodyRaw) as { phone?: string }) : {}
          const cleanPhone = normalizePhoneNumber(parsed.phone || '')

          if (cleanPhone.length < 8) {
            sendJson(res, 400, { ok: false, error: 'Número inválido. Incluye código de país.' })
            return
          }

          if (!activeSocket) {
            sendJson(res, 503, { ok: false, error: 'El socket de WhatsApp aún no está listo.' })
            return
          }

          const creds = activeSocket.authState?.creds
          if (creds?.registered || creds?.me) {
            sendJson(res, 400, { ok: false, error: 'Esta sesión ya está vinculada.' })
            return
          }

          const rawCode = await activeSocket.requestPairingCode(cleanPhone)
          const formatted = rawCode.match(/.{1,4}/g)?.join(' ') || rawCode

          touchPairingState({
            status: 'waiting_auth',
            pairingCode: formatted,
            pairingPhone: cleanPhone,
            errorMessage: null
          })

          sendJson(res, 200, { ok: true, code: formatted, phone: cleanPhone })
        } catch (err) {
          const msg = (err as Error)?.message || 'No se pudo generar el código.'
          touchPairingState({ errorMessage: msg })
          sendJson(res, 500, { ok: false, error: msg })
        }
      })
      return
    }

    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('Not found')
  })

  server.listen(WEB_PORT, () => {
    console.log(`Página de emparejamiento lista en el puerto ${WEB_PORT}`)
    startKeepAlivePinger()
  })
}

// --- Reconexión -----------------------------------------------------------------

function backoffMs(): number {
  return Math.min(30_000, 1_500 * 2 ** Math.min(reconnectAttempts, 5))
}

function scheduleReconnect(delayMs: number): void {
  if (reconnectTimer) return
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null
    startTetoBot().catch(err => {
      console.error('Error al reiniciar el bot:', (err as Error)?.message || err)
      reconnectAttempts += 1
      scheduleReconnect(backoffMs())
    })
  }, delayMs)
}

// --- Mensajes ---------------------------------------------------------------------

async function handleIncomingMessage(
  sock: WASocket,
  store: DbState,
  msg: proto.IWebMessageInfo
): Promise<void> {
  const key = msg.key
  if (!msg.message || !key) return

  // Evita bucles cuando el propio bot envía mensajes (incluso si fromMe es true).
  if (key.id && recentBotMessageIds.has(key.id)) return

  const chatId = key.remoteJid
  if (!chatId) return

  if (messageAgeSeconds(msg) > MAX_MESSAGE_AGE_S) return

  const senderId = getParticipantJid(msg)
  const text = extractMessageText(msg)
  if (!text) return

  const chatRecord = getOrCreateChat(store, chatId)
  const userRecord = getOrCreateUser(store, senderId)
  const prefix = getChatPrefix(chatRecord)

  let stateChanged = false

  if (text.startsWith(prefix)) {
    const withoutPrefix = text.slice(prefix.length).trim()
    const [rawCmd, ...rest] = withoutPrefix.split(/\s+/)
    const command = rawCmd ? findCommand(rawCmd) : undefined

    if (command) {
      const wrappedSock = new Proxy(sock, {
        get(target, prop, receiver) {
          const val = Reflect.get(target, prop, receiver)
          if (prop === 'sendMessage' && typeof val === 'function') {
            return async (...args: unknown[]) => {
              const sent = await (val as (...a: unknown[]) => Promise<unknown>).apply(target, args)
              trackBotSentMessage(sent)
              return sent
            }
          }
          return typeof val === 'function' ? val.bind(target) : val
        }
      })

      try {
        await command.execute({
          sock: wrappedSock,
          chatId,
          senderId,
          msg,
          rawArgs: rest.join(' '),
          chatRecord,
          userRecord,
          store
        })
        stateChanged = true
      } catch (err) {
        console.error(`Error en comando "${command.name}":`, (err as Error)?.message || err)
      }
    }
  }

  if (stateChanged) {
    await saveDb(store)
  }
}

// --- Arranque ----------------------------------------------------------------------

export async function startTetoBot(): Promise<void> {
  startPairingWebServer()
  await loadCommandsFromDir()

  const dbInfo = getDbInfo()
  console.log(`Iniciando Kasane Teto [BD: ${dbInfo.driver} -> ${dbInfo.target}]`)

  // Una sola copia en memoria: evita que dos stores se pisen al guardar.
  if (!dbStore) dbStore = await loadDb()
  const store = dbStore

  const { state, saveCreds, clearAuthState } = await useStoreAuthState()
  const { version } = await fetchLatestBaileysVersion()

  touchPairingState({
    status: state.creds.me ? 'reconnecting' : 'waiting_auth',
    errorMessage: null
  })

  const sock = makeWASocket({
    version,
    auth: state,
    logger: pino({ level: process.env.BAILEYS_LOG_LEVEL || 'silent' })
  })

  activeSocket = sock
  sock.ev.on('creds.update', saveCreds)

  const envPairingPhone = normalizePhoneNumber(process.env.PAIRING_NUMBER || '')
  if (envPairingPhone && !sock.authState.creds.me) {
    setTimeout(async () => {
      try {
        const code = await sock.requestPairingCode(envPairingPhone)
        const formatted = code.match(/.{1,4}/g)?.join(' ') || code
        touchPairingState({
          status: 'waiting_auth',
          pairingCode: formatted,
          pairingPhone: envPairingPhone
        })
        console.log(`Código de emparejamiento (+${envPairingPhone}): ${formatted}`)
      } catch (err) {
        console.error(
          'Error en código automático por env:',
          (err as Error)?.message || err
        )
      }
    }, 2500)
  }

  sock.ev.on('connection.update', async update => {
    const { connection, lastDisconnect, qr } = update

    if (qr) {
      touchPairingState({
        status: 'waiting_auth',
        qrText: qr
      })
    }

    if (connection === 'close') {
      const statusCode = (
        lastDisconnect?.error as { output?: { statusCode?: number } } | undefined
      )?.output?.statusCode
      const isLoggedOut = statusCode === DisconnectReason.loggedOut

      sock.ev.removeAllListeners('messages.upsert')

      if (isLoggedOut) {
        console.warn(
          '[auth] WhatsApp cerró la sesión (401). Se borran las credenciales y se pedirá un emparejamiento nuevo.'
        )
        await clearAuthState()
      } else {
        await saveCreds()
      }

      touchPairingState({
        status: isLoggedOut ? 'waiting_auth' : 'reconnecting',
        qrText: null,
        pairingCode: isLoggedOut ? null : pairingState.pairingCode
      })

      let delay: number
      if (statusCode === DisconnectReason.restartRequired) {
        delay = 500 // normal justo después de emparejar
      } else if (statusCode === DisconnectReason.connectionReplaced) {
        delay = 60_000 // otra instancia usa la sesión: no pelear por ella
        console.warn('[auth] Sesión reemplazada por otra instancia. Reintento en 60 s.')
      } else if (isLoggedOut) {
        delay = 1_500
      } else {
        reconnectAttempts += 1
        delay = backoffMs()
      }

      console.log(
        `Conexión cerrada (código ${statusCode ?? 'desconocido'}). Reconectando en ${Math.round(delay / 1000)} s.`
      )
      scheduleReconnect(delay)
    } else if (connection === 'open') {
      reconnectAttempts = 0
      touchPairingState({
        status: 'connected',
        qrText: null,
        pairingCode: null,
        errorMessage: null
      })
      console.log('Kasane Teto conectada y lista para vigilar el pan.')
    }
  })

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return

    for (const msg of messages) {
      try {
        await handleIncomingMessage(sock, store, msg)
      } catch (err) {
        console.error('Error procesando mensaje:', (err as Error)?.message || err)
      }
    }
  })
}

startTetoBot().catch(err => {
  console.error('Error al iniciar el bot:', (err as Error)?.message || err)
  scheduleReconnect(backoffMs())
})
