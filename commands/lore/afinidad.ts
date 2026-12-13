import type { proto } from '@whiskeysockets/baileys'
import { getLoreState, saveLoreState } from '../../src/core/loreStore.js'
import type { BotCommand, CommandContext } from '../../src/types/teto.js'

function buildAffinityBar(score: number): string {
  const filled = Math.max(0, Math.min(10, Math.round(score / 10)))
  return `${'▰'.repeat(filled)}${'▱'.repeat(10 - filled)}`
}

function getAffinityReaction(score: number): string {
  if (score >= 80) {
    return '¡N-no creas que somos mejores amigos ni nada por el estilo! ...Pero si hay pan, te guardo un pedazo.'
  }
  if (score >= 50) {
    return 'Ya me caes menos mal que al principio. Un poquito. Apenas perceptible.'
  }
  if (score >= 25) {
    return 'Apenas nos estamos conociendo y ya vienes a molestar. Demuestra que vales la pena.'
  }
  return '¡Hmph! ¿De dónde sacaste tanta confianza? Sube ese porcentaje antes de pedirme favores.'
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
    // Ignorar si no se puede reaccionar
  }
}

export const afinidadCommand: BotCommand = {
  name: 'afinidad',
  aliases: ['cercania', 'lazo'],
  category: 'Teto, lore y baguette',
  description: 'Mide el nivel de confianza o afinidad con Kasane Teto.',

  async execute({ sock, chatId, senderId, msg }: CommandContext) {
    const userTag = (senderId || '').split('@')[0] || 'usuario'
    const mentions = senderId ? [senderId] : []
    const quoteOpt = msg ? ({ quoted: msg as never } as const) : undefined

    await reactWithBaguette(sock, chatId, msg)

    const current = await getLoreState(chatId, senderId || 'anon')
    const nextAffinity = Math.min(100, current.affinity + 2)
    const saved = await saveLoreState(chatId, senderId || 'anon', {
      affinity: nextAffinity
    })

    const bar = buildAffinityBar(saved.affinity)
    const reaction = getAffinityReaction(saved.affinity)

    await sock.sendMessage(
      chatId,
      {
        text: `🥖 **Afinidad con @${userTag}:** **${saved.affinity}/100** (+2)\n\`${bar}\`\n\n*"${reaction}"*`,
        mentions
      },
      quoteOpt
    )
  }
}
