import type { proto } from '@whiskeysockets/baileys'
import { getAccount, saveAccount } from '../../src/core/economyStore.js'
import type { BotCommand, CommandContext } from '../../src/types/teto.js'

const JOBS: Array<{ title: string; min: number; max: number }> = [
  { title: 'Amasaste masa madre en la panadería de Teto', min: 20, max: 55 },
  { title: 'Repartiste baguettes calientes por todo el barrio', min: 25, max: 60 },
  { title: 'Cuidaste la corteza dorada en el horno de piedra', min: 30, max: 70 },
  { title: 'Ordenaste la vitrina de pan recién salido', min: 15, max: 50 }
]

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

export const hornearCommand: BotCommand = {
  name: 'hornear',
  aliases: ['amasar', 'encargo'],
  category: 'Economía',
  description: 'Trabaja en la panadería de Teto para ganar baguettes.',

  async execute({ sock, chatId, senderId, msg }: CommandContext) {
    const userTag = (senderId || '').split('@')[0] || 'usuario'
    const mentions = senderId ? [senderId] : []
    const quoteOpt = msg ? ({ quoted: msg as never } as const) : undefined

    await reactWithBaguette(sock, chatId, msg)

    const job = JOBS[Math.floor(Math.random() * JOBS.length)]
    const earned = Math.floor(Math.random() * (job.max - job.min + 1)) + job.min

    const acc = await getAccount(chatId, senderId || 'anon')
    acc.balance += earned
    const saved = await saveAccount(acc)

    await sock.sendMessage(
      chatId,
      {
        text: `🥖 ${job.title} y ganaste **+${earned}** baguettes, @${userTag}.\nSaldo en mano: **${saved.balance}**.`,
        mentions
      },
      quoteOpt
    )
  }
}
