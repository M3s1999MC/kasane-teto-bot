import http from 'node:http'
import makeWASocket, {
  DisconnectReason,
  fetchLatestBaileysVersion
} from '@whiskeysockets/baileys'
import type { WASocket, proto } from '@whiskeysockets/baileys'
import { menuCommand } from './commands/system/menu.js'
import {
  getDbInfo,
  getOrCreateChat,
  getOrCreateUser,
  loadDb,
  saveDb,
  useStoreAuthState
} from './database/tetoDb.js'
import { handleTetoAiChat } from './handlers/aiChat.js'
import { getChatPrefix } from './src/core/prefix.js'
import type { BotCommand } from './src/types/teto.js'

const COMMANDS: BotCommand[] = [menuCommand]
const WEB_PORT = Number(process.env.PAIRING_PORT || process.env.PORT || 3000)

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
let isRestartingSocket = false

const pairingState: PairingState = {
  status: 'starting',
  qrText: null,
  pairingCode: null,
  pairingPhone: null,
  lastUpdated: new Date().toISOString(),
  errorMessage: null
}

function touchPairingState(patch: Partial<PairingState>): void {
  Object.assign(pairingState, patch, {
    lastUpdated: new Date().toISOString()
  })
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

function normalizeJid(jid?: string | null): string {
  if (!jid) return ''
  return jid.replace(/:\d+@/, '@').toLowerCase()
}

function isReplyToBotMessage(msg: proto.IWebMessageInfo, sock: WASocket): boolean {
  const m = msg.message
  const contextInfo =
    m?.extendedTextMessage?.contextInfo ||
    m?.imageMessage?.contextInfo ||
    m?.videoMessage?.contextInfo ||
    m?.audioMessage?.contextInfo ||
    m?.documentMessage?.contextInfo ||
    m?.stickerMessage?.contextInfo

  const quotedParticipant = normalizeJid(contextInfo?.participant)
  if (!quotedParticipant) return false

  const botJid = normalizeJid(sock.user?.id)
  const botLid = normalizeJid(sock.user?.lid)

  return Boolean(
    (botJid && quotedParticipant === botJid) ||
      (botLid && quotedParticipant === botLid)
  )
}

function mentionsTetoName(text: string): boolean {
  return /\b(teto|kasane\s+teto)\b/i.test(text)
}

function shouldTriggerTetoAi(
  msg: proto.IWebMessageInfo,
  text: string,
  sock: WASocket
): boolean {
  return isReplyToBotMessage(msg, sock) || mentionsTetoName(text)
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

    let lastQrRendered = ''

    async function refreshStatus() {
      try {
        const res = await fetch('/api/status', { cache: 'no-store' })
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
        const res = await fetch('/api/pair-code', {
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

  const server = http.createServer((req, res) => {
    const url = req.url || '/'
    const method = req.method || 'GET'

    if (method === 'GET' && (url === '/' || url.startsWith('/pair'))) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
      res.end(renderPairingHtml())
      return
    }

    if (method === 'GET' && url.startsWith('/api/status')) {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' })
      res.end(JSON.stringify(pairingState))
      return
    }

    if (method === 'POST' && url.startsWith('/api/pair-code')) {
      let bodyRaw = ''
      req.on('data', chunk => {
        bodyRaw += String(chunk)
      })
      req.on('end', async () => {
        try {
          const parsed = bodyRaw ? (JSON.parse(bodyRaw) as { phone?: string }) : {}
          const cleanPhone = normalizePhoneNumber(parsed.phone || '')

          if (cleanPhone.length < 8) {
            res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' })
            res.end(
              JSON.stringify({
                ok: false,
                error: 'Número inválido. Incluye código de país.'
              })
            )
            return
          }

          if (!activeSocket) {
            res.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8' })
            res.end(
              JSON.stringify({
                ok: false,
                error: 'El socket de WhatsApp aún no está listo.'
              })
            )
            return
          }

          if (activeSocket.authState?.creds?.registered) {
            res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' })
            res.end(
              JSON.stringify({
                ok: false,
                error: 'Esta sesión ya está vinculada.'
              })
            )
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

          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' })
          res.end(JSON.stringify({ ok: true, code: formatted, phone: cleanPhone }))
        } catch (err) {
          const msg = (err as Error)?.message || 'No se pudo generar el código.'
          touchPairingState({ errorMessage: msg })
          res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' })
          res.end(JSON.stringify({ ok: false, error: msg }))
        }
      })
      return
    }

    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('Not found')
  })

  server.listen(WEB_PORT, () => {
    console.log(`Página de emparejamiento lista en el puerto ${WEB_PORT}`)
  })
}

export async function startTetoBot(): Promise<void> {
  startPairingWebServer()

  const dbInfo = getDbInfo()
  console.log(`Iniciando Kasane Teto [BD: ${dbInfo.driver} -> ${dbInfo.target}]`)

  const store = await loadDb()
  const { state, saveCreds, clearAuthState } = await useStoreAuthState()
  const { version } = await fetchLatestBaileysVersion()

  touchPairingState({
    status: state.creds.registered ? 'reconnecting' : 'waiting_auth',
    errorMessage: null
  })

  const sock = makeWASocket({
    version,
    auth: state
  })

  activeSocket = sock
  isRestartingSocket = false
  sock.ev.on('creds.update', saveCreds)

  const envPairingPhone = normalizePhoneNumber(process.env.PAIRING_NUMBER || '')
  if (envPairingPhone && !sock.authState.creds.registered) {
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
        lastDisconnect?.error as { output?: { statusCode?: number } }
      )?.output?.statusCode
      const isLoggedOut = statusCode === DisconnectReason.loggedOut

      if (isLoggedOut) {
        await clearAuthState()
      }

      const shouldReconnect = !isLoggedOut

      touchPairingState({
        status: shouldReconnect ? 'reconnecting' : 'waiting_auth',
        qrText: null,
        pairingCode: isLoggedOut ? null : pairingState.pairingCode
      })

      console.log('Conexión cerrada. Reconectar:', shouldReconnect)
      if (shouldReconnect && !isRestartingSocket) {
        isRestartingSocket = true
        setTimeout(() => {
          void startTetoBot()
        }, 1500)
      }
    } else if (connection === 'open') {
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
      if (!msg.message || msg.key.fromMe) continue

      const chatId = msg.key.remoteJid
      if (!chatId) continue

      const senderId = msg.key.participant || chatId
      const text = extractMessageText(msg)
      if (!text) continue

      const chatRecord = getOrCreateChat(store, chatId)
      const userRecord = getOrCreateUser(store, senderId)
      const prefix = getChatPrefix(chatRecord)

      let stateChanged = false

      if (text.startsWith(prefix)) {
        const withoutPrefix = text.slice(prefix.length).trim()
        const [rawCmd, ...rest] = withoutPrefix.split(/\s+/)
        const command = rawCmd ? findCommand(rawCmd) : undefined

        if (command) {
          await command.execute({
            sock,
            chatId,
            senderId,
            msg,
            rawArgs: rest.join(' '),
            chatRecord,
            userRecord,
            store
          })
          stateChanged = true
        }
      } else if (
        !chatRecord.muted &&
        shouldTriggerTetoAi(msg, text, sock)
      ) {
        const reply = await handleTetoAiChat({
          promptText: text,
          chatRecord,
          userRecord
        })
        await sock.sendMessage(chatId, { text: reply }, { quoted: msg as never })
        stateChanged = true
      }

      if (stateChanged) {
        await saveDb(store)
      }
    }
  })
}

void startTetoBot()
