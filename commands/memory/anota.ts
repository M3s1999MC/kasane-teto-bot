import type { proto } from '@whiskeysockets/baileys'
import { addMemory } from '../../src/core/memoryStore.js'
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

export const anotaCommand: BotCommand = {
  name: 'anota',
  aliases: ['guarda', 'graba'],
  category: 'Memoria y recuerdos',
  description: 'Guarda un dato o preferencia en la memoria de Teto.',

  async execute({ sock, chatId, senderId, msg, rawArgs, chatRecord }: CommandContext) {
    const prefix = getChatPrefix(chatRecord)
    const userTag = (senderId || '').split('@')[0] || 'usuario'
    const mentions = senderId ? [senderId] : []
    const quoteOpt = msg ? ({ quoted: msg as never } as const) : undefined

    await reactWithBaguette(sock, chatId, msg)

    const note = (rawArgs || '').trim()
    if (!note) {
      await sock.sendMessage(
        chatId,
        {
          text: `🥖 Dime qué quieres que anote. Ejemplo: \`${prefix}anota Mi pan favorito es la baguette crujiente\`, @${userTag}.`,
          mentions
        },
        quoteOpt
      )
      return
    }

    const saved = await addMemory(chatId, senderId || 'anon', note)

    await sock.sendMessage(
      chatId,
      {
        text: `🥖 ¡Hmph! Lo anoté bajo el **#${saved.id}** para que no digas que no te hago caso: *"${saved.content}"*, @${userTag}.`,
        mentions
      },
      quoteOpt
    )
  }
}
