import type { proto } from '@whiskeysockets/baileys'
import { getAccount, saveAccount } from '../../src/core/economyStore.js'
import type { BotCommand, CommandContext } from '../../src/types/teto.js'

const COOLDOWN_MS = 24 * 60 * 60 * 1000
const DAILY_REWARD = 100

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

function formatRemaining(ms: number): string {
  const totalSec = Math.max(1, Math.floor(ms / 1000))
  const hrs = Math.floor(totalSec / 3600)
  const mins = Math.floor((totalSec % 3600) / 60)
  return `${hrs}h ${mins}m`
}

export const desayunoCommand: BotCommand = {
  name: 'desayuno',
  aliases: ['racion', 'reparto'],
  category: 'Economía',
  description: 'Reclama tu ración diaria de baguettes cada 24 horas.',

  async execute({ sock, chatId, senderId, msg }: CommandContext) {
    const userTag = (senderId || '').split('@')[0] || 'usuario'
    const mentions = senderId ? [senderId] : []
    const quoteOpt = msg ? ({ quoted: msg as never } as const) : undefined

    await reactWithBaguette(sock, chatId, msg)

    const acc = await getAccount(chatId, senderId || 'anon')
    const now = Date.now()
    const last = acc.lastDailyAt ? Date.parse(acc.lastDailyAt) : 0

    if (last > 0 && now - last < COOLDOWN_MS) {
      const rest = formatRemaining(COOLDOWN_MS - (now - last))
      await sock.sendMessage(
        chatId,
        {
          text: `🥖 ¡Hmph! Ya cobraste tu desayuno de hoy, @${userTag}. Vuelve en **${rest}** si no quieres que me coma tu parte.`,
          mentions
        },
        quoteOpt
      )
      return
    }

    acc.balance += DAILY_REWARD
    acc.lastDailyAt = new Date(now).toISOString()
    const saved = await saveAccount(acc)

    await sock.sendMessage(
      chatId,
      {
        text: `🥖 ¡Toma tu ración de desayuno de **+${DAILY_REWARD}** baguettes, @${userTag}! Ahora llevas **${saved.balance}** en mano. ¡No las desperdicies!`,
        mentions
      },
      quoteOpt
    )
  }
}
