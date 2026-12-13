import type { proto } from '@whiskeysockets/baileys'
import { getLoreState, saveLoreState } from '../../src/core/loreStore.js'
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
    // Ignorar si no se puede reaccionar
  }
}

export const baguetteCommand: BotCommand = {
  name: 'baguette',
  aliases: ['pan', 'horneado'],
  category: 'Teto, lore y baguette',
  description: 'Trae y comparte una baguette recién horneada con estilo tsundere.',

  async execute({ sock, chatId, senderId, msg, rawArgs }: CommandContext) {
    const userTag = (senderId || '').split('@')[0] || 'usuario'
    const mentions = senderId ? [senderId] : []
    const quoteOpt = msg ? ({ quoted: msg as never } as const) : undefined

    await reactWithBaguette(sock, chatId, msg)

    const current = await getLoreState(chatId, senderId || 'anon')
    const nextBaguettes = current.baguettesShared + 1
    const nextAffinity = Math.min(100, current.affinity + 3)

    await saveLoreState(chatId, senderId || 'anon', {
      baguettesShared: nextBaguettes,
      affinity: nextAffinity
    })

    const note = (rawArgs || '').trim()
    const extra = note ? ` (con el detalle de *"${note}"*)` : ''

    await sock.sendMessage(
      chatId,
      {
        text: `🥖 **¡Baguette recién horneada!**\nToma tu porción, @${userTag}${extra}—pero no creas que te voy a dar toda la barra. ¡Ya van **${nextBaguettes}** compartidas contigo! *(Afinidad +3 → ${nextAffinity}/100)*`,
        mentions
      },
      quoteOpt
    )
  }
}
