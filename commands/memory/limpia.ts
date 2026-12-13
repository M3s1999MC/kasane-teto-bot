import type { proto } from '@whiskeysockets/baileys'
import { clearRecentThread } from '../../src/core/memoryStore.js'
import { getChatPrefix } from '../../src/core/prefix.js'
import type { BotCommand, CommandContext } from '../../src/types/teto.js'

async function reactWithBaguette(
  sock: CommandContext['sock'],
  chatId: string,
  msg: proto.IWebMessageInfo | undefined
): Promise<void> {
  const key = msg?.key
  if (!key?.id) return
  try {
    await sock.sendMessage(chatId, {
      react: { text: '🥖', key }
    } as never)
  } catch {
    // Ignorar fallo de reacción
  }
}

export const limpiaCommand: BotCommand = {
  name: 'limpia',
  aliases: ['resetea', 'borrahilo'],
  category: 'Memoria y recuerdos',
  description: 'Limpia el hilo reciente de conversación sin borrar tus recuerdos fijos.',

  async execute({ sock, chatId, senderId, msg, chatRecord }: CommandContext) {
    const prefix = getChatPrefix(chatRecord)
    const userTag = (senderId || '').split('@')[0] || 'usuario'
    const mentions = senderId ? [senderId] : []
    const quoteOpt = msg ? ({ quoted: msg as never } as const) : undefined

    await reactWithBaguette(sock, chatId, msg)

    const removedMessages = await clearRecentThread(chatId, senderId || 'anon')
    const detail =
      removedMessages > 0
        ? ` (${removedMessages} mensajes del hilo reciente eliminados)`
        : ''

    await sock.sendMessage(
      chatId,
      {
        text: `🥖 ¡Hmph! Hilo reciente limpio${detail}, @${userTag}. Tus recuerdos fijos en \`${prefix}recuerdos\` siguen intactos.`,
        mentions
      },
      quoteOpt
    )
  }
}
