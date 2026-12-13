import type { proto } from '@whiskeysockets/baileys'
import { deleteMemory } from '../../src/core/memoryStore.js'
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

export const borraCommand: BotCommand = {
  name: 'borra',
  aliases: ['olvida', 'descarta'],
  category: 'Memoria y recuerdos',
  description: 'Borra un recuerdo puntual por número o palabra clave.',

  async execute({ sock, chatId, senderId, msg, rawArgs, chatRecord }: CommandContext) {
    const prefix = getChatPrefix(chatRecord)
    const userTag = (senderId || '').split('@')[0] || 'usuario'
    const mentions = senderId ? [senderId] : []
    const quoteOpt = msg ? ({ quoted: msg as never } as const) : undefined

    await reactWithBaguette(sock, chatId, msg)

    const selector = (rawArgs || '').trim()
    if (!selector) {
      await sock.sendMessage(
        chatId,
        {
          text: `🥖 Indica el número o palabra clave del recuerdo a borrar. Ejemplo: \`${prefix}borra 1\` o \`${prefix}borra baguette\`, @${userTag}.`,
          mentions
        },
        quoteOpt
      )
      return
    }

    const removed = await deleteMemory(chatId, senderId || 'anon', selector)
    if (!removed) {
      await sock.sendMessage(
        chatId,
        {
          text: `🌀 No encontré ningún recuerdo que coincida con *"${selector}"*, @${userTag}. Usa \`${prefix}recuerdos\` para revisar la lista.`,
          mentions
        },
        quoteOpt
      )
      return
    }

    await sock.sendMessage(
      chatId,
      {
        text: `🥖 Listo, borré el recuerdo **#${removed.id}** (*"${removed.content}"*). ¡Ya no me culpes si se me olvida!, @${userTag}.`,
        mentions
      },
      quoteOpt
    )
  }
}
