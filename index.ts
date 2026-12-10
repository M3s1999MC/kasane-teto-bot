import makeWASocket, {
  DisconnectReason,
  useMultiFileAuthState
} from '@whiskeysockets/baileys'
import type { proto } from '@whiskeysockets/baileys'
import { menuCommand } from './commands/system/menu.js'
import {
  getDbInfo,
  getOrCreateChat,
  getOrCreateUser,
  loadDb,
  saveDb
} from './database/tetoDb.js'
import { handleTetoAiChat } from './handlers/aiChat.js'
import { getChatPrefix } from './src/core/prefix.js'
import type { BotCommand } from './src/types/teto.js'

const COMMANDS: BotCommand[] = [menuCommand]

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
    cmd => cmd.name.toLowerCase() === clean || (cmd.aliases || []).some(a => a.toLowerCase() === clean)
  )
}

export async function startTetoBot(): Promise<void> {
  const dbInfo = getDbInfo()
  console.log(`Iniciando Kasane Teto [BD: ${dbInfo.driver} -> ${dbInfo.target}]`)

  const store = await loadDb()
  const { state, saveCreds } = await useMultiFileAuthState('auth_info')

  const sock = makeWASocket({
    auth: state,
    printQRInTerminal: true
  })

  sock.ev.on('creds.update', saveCreds)

  sock.ev.on('connection.update', update => {
    const { connection, lastDisconnect } = update
    if (connection === 'close') {
      const statusCode = (lastDisconnect?.error as { output?: { statusCode?: number } })?.output
        ?.statusCode
      const shouldReconnect = statusCode !== DisconnectReason.loggedOut
      console.log('Conexión cerrada. Reconectar:', shouldReconnect)
      if (shouldReconnect) {
        void startTetoBot()
      }
    } else if (connection === 'open') {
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
      } else if (!chatRecord.muted) {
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
