import makeWASocket, { useMultiFileAuthState, DisconnectReason } from 'baileys'
import { Boom } from '@hapi/boom'
import qrcode from 'qrcode-terminal'
import { getChatPrefix, parseCommand, validateAndSetPrefix } from './src/core/prefix.js'
import { sendText } from './src/core/messageSender.js'
import {
  generateTetoReply,
  getChatRecord,
  getUserRecord,
  loadState,
  saveState
} from './handlers/aiChat.js'

function extractText(msg) {
  return (
    msg.message?.conversation ||
    msg.message?.extendedTextMessage?.text ||
    ''
  ).trim()
}

function isGroupJid(jid) {
  return jid.endsWith('@g.us')
}

async function startTetoBot() {
  const { state, saveCreds } = await useMultiFileAuthState('auth_info')
  const sock = makeWASocket({ auth: state })

  sock.ev.on('creds.update', saveCreds)

  sock.ev.on('connection.update', ({ connection, lastDisconnect, qr }) => {
    if (qr) {
      qrcode.generate(qr, { small: true })
    }

    if (connection === 'close') {
      const code = lastDisconnect?.error instanceof Boom
        ? lastDisconnect.error.output?.statusCode
        : undefined
      const shouldReconnect = code !== DisconnectReason.loggedOut
      console.log('Conexión cerrada. Reconectar:', shouldReconnect)
      if (shouldReconnect) startTetoBot()
    } else if (connection === 'open') {
      console.log('Kasane Teto está conectada y lista en WhatsApp.')
    }
  })

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return

    for (const msg of messages) {
      if (!msg.key?.remoteJid || msg.key.fromMe) continue

      const text = extractText(msg)
      if (!text) continue

      const chatId = msg.key.remoteJid
      const senderId = msg.key.participant || chatId
      const store = loadState()
      const chatRecord = getChatRecord(store, chatId)
      const userRecord = getUserRecord(store, senderId)
      const prefix = getChatPrefix(chatRecord)

      const parsedCmd = parseCommand(text, prefix)

      if (parsedCmd) {
        const { command, rawArgs } = parsedCmd

        if (command === 'llave' || command === 'signo' || command === 'prefijo') {
          if (!rawArgs) {
            await sendText(
              sock,
              chatId,
              `Mi prefijo actual aquí es \`${prefix}\`. Usa \`${prefix}llave $\` para cambiarlo.`,
              msg
            )
            continue
          }

          if (rawArgs.toLowerCase() === 'reset') {
            chatRecord.prefix = '#'
            saveState(store)
            await sendText(sock, chatId, '¡Listo! Volví a usar el prefijo `#`.', msg)
            continue
          }

          const res = validateAndSetPrefix(chatRecord, rawArgs)
          if (!res.ok) {
            await sendText(sock, chatId, `¡Hmph! ${res.message}`, msg)
          } else {
            saveState(store)
            await sendText(
              sock,
              chatId,
              `¡Anotado! A partir de ahora atiendo con \`${res.prefix}\` en este chat.`,
              msg
            )
          }
          continue
        }

        if (command === 'pulso' || command === 'vibra' || command === 'humor') {
          await sendText(
            sock,
            chatId,
            `• Humor: ${chatRecord.mood}\n• Afinidad contigo: ${userRecord.affection}\n• Recuerdos guardados: ${userRecord.memories.length}\n• Prefijo: \`${prefix}\``,
            msg
          )
          continue
        }

        if (command === 'anota' || command === 'guarda') {
          if (!rawArgs) {
            await sendText(sock, chatId, `Dime qué quieres que recuerde. Ej: \`${prefix}anota me gusta el pan dulce\``, msg)
            continue
          }
          userRecord.memories.push(rawArgs)
          userRecord.memories = userRecord.memories.slice(-30)
          saveState(store)
          await sendText(sock, chatId, `¡Lo guardé en mi memoria! "${rawArgs}"`, msg)
          continue
        }

        if (command === 'repertorio' || command === 'cartel' || command === 'indice') {
          await sendText(
            sock,
            chatId,
            `Repertorio inicial de Teto (prefijo \`${prefix}\`):\n` +
            `• \`${prefix}repertorio\` — Ver comandos\n` +
            `• \`${prefix}llave <símbolo>\` — Cambiar prefijo\n` +
            `• \`${prefix}pulso\` — Estado, humor y afinidad\n` +
            `• \`${prefix}anota <dato>\` — Guardar un recuerdo\n` +
            `En chat privado (o mencionándome) también podemos conversar libremente.`,
            msg
          )
          continue
        }

        await sendText(
          sock,
          chatId,
          `Ese comando (\`${prefix}${command}\`) aún está en construcción. Prueba \`${prefix}repertorio\`.`,
          msg
        )
        continue
      }

      if (chatRecord.muted) continue

      const mentionedJids = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid || []
      const botId = sock.user?.id?.split(':')[0]
      const wasMentioned = mentionedJids.some(jid => jid.startsWith(botId || ''))
      const shouldReply = !isGroupJid(chatId) || wasMentioned

      if (!shouldReply) continue

      try {
        const { reply } = await generateTetoReply({
          chatId,
          userId: senderId,
          userText: text
        })
        await sendText(sock, chatId, reply, msg)
      } catch (err) {
        console.error('Error en aiChat:', err)
        await sendText(sock, chatId, '¡Ay, se me cruzaron los cables por un segundo! Inténtalo de nuevo.', msg)
      }
    }
  })
}

startTetoBot()
