import { getDbInfo } from '../../database/tetoDb.js'
import { getChatPrefix } from '../../src/core/prefix.js'
import type { BotCommand, CommandContext } from '../../src/types/teto.js'

export const estadoRedCommand: BotCommand = {
  name: 'estado_red',
  aliases: ['conexion_bot', 'enlace_red', 'socket_bot'],
  category: 'Sistema, diagnóstico y herramientas',
  description: 'Verifica el estado del enlace de WhatsApp y la conexión con la base de datos.',

  async execute({ sock, chatId, senderId, msg, chatRecord }: CommandContext) {
    const startedAt = Date.now()
    const userTag = (senderId || '').split('@')[0]
    const prefix = getChatPrefix(chatRecord)
    const dbInfo = getDbInfo()
    const botJid = (sock as { user?: { id?: string } })?.user?.id ?? 'conectado'
    const rttMs = Math.max(1, Date.now() - startedAt)

    const text = [
      '🌀 *ESTADO DE ENLACE Y RED*',
      `• *Sesión WA:* Activa (\`${botJid.split(':')[0]}\`)`,
      `• *Base de datos:* \`${dbInfo.driver}\` · *Respuesta local:* \`${rttMs} ms\``,
      `• *Prefijo sala:* \`${prefix}\``,
      `🥖 La línea está despejada, @${userTag}. No la satures con tonterías.`
    ].join('\n')

    await sock.sendMessage(
      chatId,
      { text, mentions: senderId ? [senderId] : [] },
      msg ? { quoted: msg as never } : undefined
    )
  }
}
