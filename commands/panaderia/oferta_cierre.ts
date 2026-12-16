import type { BotCommand } from '../../src/types/teto.js'
import { getUserTag, sendTetoReply } from '../../src/utils/tetoPanUtils.js'

export const ofertaCierreCommand: BotCommand = {
  name: 'oferta_cierre',
  aliases: ['ultima_tanda', 'remate_horno', 'promo_cierre'],
  category: 'Panadería, trigo y baguettes',
  description: 'Muestra la promoción de última tanda al cerrar el horno.',

  async execute(ctx) {
    const userTag = getUserTag(ctx.senderId)

    await sendTetoReply(
      ctx,
      `🥖 *OFERTA DE CIERRE:* Última tanda del día con \`20%\` de descuento simbólico antes de apagar el horno, @${userTag}.`
    )
  }
}
