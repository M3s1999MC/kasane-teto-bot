import type { proto } from '@whiskeysockets/baileys'
import { getAccount, saveAccount } from '../../src/core/economyStore.js'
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

export const bovedaCommand: BotCommand = {
  name: 'boveda',
  aliases: ['caja', 'guardar', 'bovedapan'],
  category: 'Economía',
  description: 'Guarda baguettes de tu mano en la caja fuerte para protegerlas.',

  async execute({ sock, chatId, senderId, msg, rawArgs, chatRecord }: CommandContext) {
    const prefix = getChatPrefix(chatRecord)
    const userTag = (senderId || '').split('@')[0] || 'usuario'
    const mentions = senderId ? [senderId] : []
    const quoteOpt = msg ? ({ quoted: msg as never } as const) : undefined

    await reactWithBaguette(sock, chatId, msg)

    const acc = await getAccount(chatId, senderId || 'anon')
    const arg = (rawArgs || '').trim().toLowerCase()

    if (!arg) {
      await sock.sendMessage(
        chatId,
        {
          text: `🥖 Indica cuánto quieres meter en la caja fuerte. Ejemplo: \`${prefix}boveda 50\` o \`${prefix}boveda todo\`, @${userTag}.`,
          mentions
        },
        quoteOpt
      )
      return
    }

    let amount = 0
    if (arg === 'todo' || arg === 'all' || arg === 'max') {
      amount = acc.balance
    } else if (/^\d+$/.test(arg)) {
      amount = Number(arg)
    } else {
      await sock.sendMessage(
        chatId,
        {
          text: `🌀 Usa un número o \`todo\`. Ejemplo: \`${prefix}boveda 25\` o \`${prefix}boveda todo\`, @${userTag}.`,
          mentions
        },
        quoteOpt
      )
      return
    }

    if (amount <= 0) {
      await sock.sendMessage(
        chatId,
        {
          text: `🥖 ¡Hmph! No tienes baguettes en mano para meter en la caja fuerte, @${userTag}.`,
          mentions
        },
        quoteOpt
      )
      return
    }

    if (acc.balance < amount) {
      await sock.sendMessage(
        chatId,
        {
          text: `🥖 Solo tienes **${acc.balance}** baguettes en mano; no puedes guardar **${amount}**, @${userTag}.`,
          mentions
        },
        quoteOpt
      )
      return
    }

    acc.balance -= amount
    acc.bank += amount
    const saved = await saveAccount(acc)

    await sock.sendMessage(
      chatId,
      {
        text: `🥖 **¡Guardado a buen recaudo!** Metiste **${amount}** baguettes en la caja fuerte, @${userTag}.\n• En mano: **${saved.balance}**\n• En caja fuerte: **${saved.bank}**`,
        mentions
      },
      quoteOpt
    )
  }
}
