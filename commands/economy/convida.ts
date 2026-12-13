import type { proto } from '@whiskeysockets/baileys'
import { getAccount, saveAccount } from '../../src/core/economyStore.js'
import { getChatPrefix } from '../../src/core/prefix.js'
import type { BotCommand, CommandContext } from '../../src/types/teto.js'

function extractRecipientJid(
  msg: proto.IWebMessageInfo | undefined,
  rawArgs: string
): string | null {
  const main = msg?.message
  const ctx =
    main?.extendedTextMessage?.contextInfo ||
    main?.imageMessage?.contextInfo ||
    main?.videoMessage?.contextInfo

  const mentioned = ctx?.mentionedJid?.[0]
  if (mentioned) return mentioned

  const quotedParticipant = ctx?.participant
  if (quotedParticipant) return quotedParticipant

  const phoneMatch = rawArgs.match(/\b(\d{7,15})\b/)
  if (phoneMatch) return `${phoneMatch[1]}@s.whatsapp.net`

  return null
}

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

export const convidaCommand: BotCommand = {
  name: 'convida',
  aliases: ['invita', 'comparte'],
  category: 'Economía',
  description: 'Comparte o transfiere baguettes de tu saldo en mano a otro usuario.',

  async execute({ sock, chatId, senderId, msg, rawArgs, chatRecord }: CommandContext) {
    const prefix = getChatPrefix(chatRecord)
    const userTag = (senderId || '').split('@')[0] || 'usuario'
    const quoteOpt = msg ? ({ quoted: msg as never } as const) : undefined

    await reactWithBaguette(sock, chatId, msg)

    const argsText = (rawArgs || '').trim()
    const amountMatch = argsText.match(/\b(\d+)\b/)
    const amount = amountMatch ? Number(amountMatch[1]) : NaN
    const recipientJid = extractRecipientJid(msg, argsText)

    if (!recipientJid || !Number.isFinite(amount) || amount <= 0) {
      await sock.sendMessage(
        chatId,
        {
          text: `🥖 Uso: \`${prefix}convida @usuario <cantidad>\` (o responde a un mensaje con \`${prefix}convida <cantidad>\`), @${userTag}.`,
          mentions: senderId ? [senderId] : []
        },
        quoteOpt
      )
      return
    }

    if (recipientJid === senderId) {
      await sock.sendMessage(
        chatId,
        {
          text: `🌀 ¡No te convides a ti mismo para presumir, @${userTag}!`,
          mentions: senderId ? [senderId] : []
        },
        quoteOpt
      )
      return
    }

    const senderAcc = await getAccount(chatId, senderId || 'anon')
    if (senderAcc.balance < amount) {
      await sock.sendMessage(
        chatId,
        {
          text: `🥖 No tienes suficientes baguettes en mano (**${senderAcc.balance}** disponibles) para convidar **${amount}**, @${userTag}.`,
          mentions: senderId ? [senderId] : []
        },
        quoteOpt
      )
      return
    }

    const receiverAcc = await getAccount(chatId, recipientJid)
    senderAcc.balance -= amount
    receiverAcc.balance += amount

    await saveAccount(senderAcc)
    await saveAccount(receiverAcc)

    const receiverTag = recipientJid.split('@')[0] || 'usuario'
    const mentions = [senderId, recipientJid].filter((x): x is string => Boolean(x))

    await sock.sendMessage(
      chatId,
      {
        text: `🥖 **¡Convite listo!** @${userTag} compartió **${amount}** baguettes con @${receiverTag}.\nTu saldo en mano ahora es **${senderAcc.balance}**.`,
        mentions
      },
      quoteOpt
    )
  }
}
