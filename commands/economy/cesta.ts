import type { proto } from '@whiskeysockets/baileys'
import { getAccount } from '../../src/core/economyStore.js'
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

export const cestaCommand: BotCommand = {
  name: 'cesta',
  aliases: ['migas', 'alacena'],
  category: 'Economía',
  description: 'Muestra tus baguettes en mano, en caja fuerte y tu total.',

  async execute({ sock, chatId, senderId, msg, chatRecord }: CommandContext) {
    const prefix = getChatPrefix(chatRecord)
    const userTag = (senderId || '').split('@')[0] || 'usuario'
    const mentions = senderId ? [senderId] : []
    const quoteOpt = msg ? ({ quoted: msg as never } as const) : undefined

    await reactWithBaguette(sock, chatId, msg)

    const acc = await getAccount(chatId, senderId || 'anon')
    const total = acc.balance + acc.bank

    await sock.sendMessage(
      chatId,
      {
        text: `🥖 **Cesta de @${userTag}:**\n• En mano: **${acc.balance}** baguettes\n• En caja fuerte: **${acc.bank}** baguettes\n• Total: **${total}** baguettes\n\nUsa \`${prefix}desayuno\` para tu ración diaria o \`${prefix}hornear\` para ganar más.`,
        mentions
      },
      quoteOpt
    )
  }
}
