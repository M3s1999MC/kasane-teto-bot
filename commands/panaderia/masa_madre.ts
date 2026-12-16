import type { BotCommand } from '../../src/types/teto.js'
import { getUserTag, pickRandom, sendTetoReply } from '../../src/utils/tetoPanUtils.js'

const ESTADOS_CEPA = [
  { dias: '412 días', aroma: 'Láctico suave y aroma a manzana verde', salud: 'Óptima' },
  { dias: '185 días', aroma: 'Burbujeo vivo y acidez equilibrada', salud: 'Estable' },
  { dias: '90 días', aroma: 'Fresco y listo para alimentar', salud: 'Activa' }
] as const

export const masaMadreCommand: BotCommand = {
  name: 'masa_madre',
  aliases: ['cultivo_antiguo', 'cepa_panadera', 'sourdough'],
  category: 'Panadería, trigo y baguettes',
  description: 'Revisa y alimenta tu cultivo de masa madre veterana.',

  async execute(ctx) {
    const userTag = getUserTag(ctx.senderId)
    const cepa = pickRandom(ESTADOS_CEPA)

    await sendTetoReply(
      ctx,
      [
        '🥖 *MASA MADRE · REGISTRO*',
        `• *Antigüedad:* \`${cepa.dias}\` · *Estado:* \`${cepa.salud}\``,
        `• *Perfil:* ${cepa.aroma}`,
        `🌀 Cuida esa cepa, @${userTag}, que tiene más años que algunos chistes del chat.`
      ].join('\n')
    )
  }
}
