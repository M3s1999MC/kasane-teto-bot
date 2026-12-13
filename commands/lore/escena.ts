import type { proto } from '@whiskeysockets/baileys'
import type { BotCommand, CommandContext } from '../../src/types/teto.js'

const SCENES: string[] = [
  `*Acto I — El último trozo*\nTeto mira por la ventana mientras cae una migaja en cámara lenta.\n—¿Por qué el mundo es tan injusto y la baguette se acabó justo cuando iba a darle el segundo mordisco? ...¡No me mires así, no estoy llorando!`,
  `*Acto único — Traición en la panadería*\nUna luz dramática ilumina a Kasane Teto en medio de la sala.\n—Juraste que traerías pan caliente. Prometiste crujido perfecto. ¡El drama de esta traición resonará en mi orgullo!`,
  `*Escena extra — Orgullo de chimera*\nTeto cruza los brazos con severidad absoluta.\n—No necesito aplausos ni explicaciones. Solo un buen escenario, una risa malvada... y una baguette entera en la mano.`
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
    // Ignorar si no se puede reaccionar
  }
}

export const escenaCommand: BotCommand = {
  name: 'escena',
  aliases: ['drama', 'teatro'],
  category: 'Teto, lore y baguette',
  description: 'Representa una escena dramática corta de Kasane Teto.',

  async execute({ sock, chatId, senderId, msg, rawArgs }: CommandContext) {
    const userTag = (senderId || '').split('@')[0] || 'usuario'
    const mentions = senderId ? [senderId] : []
    const quoteOpt = msg ? ({ quoted: msg as never } as const) : undefined

    await reactWithBaguette(sock, chatId, msg)

    const topic = (rawArgs || '').trim()
    const baseScene = SCENES[Math.floor(Math.random() * SCENES.length)]
    const topicLine = topic ? `\n*Tema impuesto por @${userTag}:* "${topic}"` : ''

    await sock.sendMessage(
      chatId,
      {
        text: `🎭 🥖 ${baseScene}${topicLine}`,
        mentions
      },
      quoteOpt
    )
  }
}
