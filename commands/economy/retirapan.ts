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

export const retirapanCommand: BotCommand = {
  name: 'retirapan',
  aliases: ['sacar', 'retira', 'sacapan'],
  category: 'Economía',
  description: 'Saca baguettes de la caja fuerte hacia tu mano.',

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
          text: `🥖 Indica cuánto quieres sacar de la caja fuerte. Ejemplo: \`${prefix}retirapan 50\` o \`${prefix}retirapan todo\`, @${userTag}.`,
          mentions
        },
        quoteOpt
      )
      return
    }

    let amount = 0
    if (arg === 'todo' || arg === 'all' || arg === 'max') {
      amount = acc.bank
    } else if (/^\d+$/.test(arg)) {
      amount = Number(arg)
    } else {
      await sock.sendMessage(
        chatId,
        {
          text: `🌀 Usa un número o \`todo\`. Ejemplo: \`${prefix}retirapan 25\` o \`${prefix}retirapan todo\`, @${userTag}.`,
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
          text: `🥖 ¡Hmph! No tienes baguettes guardadas en la caja fuerte para sacar, @${userTag}.`,
          mentions
        },
        quoteOpt
      )
      return
    }

    if (acc.bank < amount) {
      await sock.sendMessage(
        chatId,
        {
          text: `🥖 Solo tienes **${acc.bank}** baguettes en la caja fuerte; no puedes sacar **${amount}**, @${userTag}.`,
          mentions
        },
        quoteOpt
      )
      return
    }

    acc.bank -= amount
    acc.balance += amount
    const saved = await saveAccount(acc)

    await sock.sendMessage(
      chatId,
      {
        text: `🥖 **¡Retiro listo!** Sacaste **${amount}** baguettes de la caja fuerte, @${userTag}.\n• En mano: **${saved.balance}**\n• En caja fuerte: **${saved.bank}**`,
        mentions
      },
      quoteOpt
    )
  }
}
