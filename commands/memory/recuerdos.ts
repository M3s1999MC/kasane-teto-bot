import type { proto } from '@whiskeysockets/baileys'
import { listMemories } from '../../src/core/memoryStore.js'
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

export const recuerdosCommand: BotCommand = {
  name: 'recuerdos',
  aliases: ['baul', 'archivo'],
  category: 'Memoria y recuerdos',
  description: 'Lista los datos o preferencias guardados.',

  async execute({ sock, chatId, senderId, msg, chatRecord }: CommandContext) {
    const prefix = getChatPrefix(chatRecord)
    const userTag = (senderId || '').split('@')[0] || 'usuario'
    const mentions = senderId ? [senderId] : []
    const quoteOpt = msg ? ({ quoted: msg as never } as const) : undefined

    await reactWithBaguette(sock, chatId, msg)

    const items = await listMemories(chatId, senderId || 'anon')
    if (items.length === 0) {
      await sock.sendMessage(
        chatId,
        {
          text: `🥖 Tu baúl está vacío, @${userTag}. Guarda algo con \`${prefix}anota <dato>\`.`,
          mentions
        },
        quoteOpt
      )
      return
    }

    const lines = items.map((m, idx) => `*${idx + 1}.* [ID #${m.id}] ${m.content}`)

    await sock.sendMessage(
      chatId,
      {
        text: `🥖 **Recuerdos guardados de @${userTag}:**\n\n${lines.join('\n')}\n\nUsa \`${prefix}borra <número>\` para quitar alguno.`,
        mentions
      },
      quoteOpt
    )
  }
}
