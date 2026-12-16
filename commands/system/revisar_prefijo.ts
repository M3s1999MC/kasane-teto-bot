import { getChatPrefix } from '../../src/core/prefix.js'
import type { BotCommand, CommandContext } from '../../src/types/teto.js'

export const revisarPrefijoCommand: BotCommand = {
  name: 'revisar_prefijo',
  aliases: ['ver_prefijo', 'signo_actual', 'prefijo_chat'],
  category: 'Sistema, prefijo y control',
  description: 'Muestra cuál prefijo está activo actualmente en el chat.',

  async execute({ sock, chatId, senderId, msg, chatRecord }: CommandContext) {
    const prefix = getChatPrefix(chatRecord)
    const userTag = (senderId || '').split('@')[0]

    await sock.sendMessage(
      chatId,
      {
        text: `🥖 El prefijo activo en este chat es \`${prefix}\`, @${userTag}. Ejemplo: \`${prefix}latido\`.`,
        mentions: senderId ? [senderId] : []
      },
      msg ? { quoted: msg as never } : undefined
    )
  }
}
