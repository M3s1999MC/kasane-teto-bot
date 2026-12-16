import type { BotCommand } from '../../src/types/teto.js'
import { getUserTag, sendTetoReply } from '../../src/utils/tetoPanUtils.js'

export const repartoExpressCommand: BotCommand = {
  name: 'reparto_express',
  aliases: ['envio_caliente', 'entrega_rapida', 'envio_pan'],
  category: 'Panadería, trigo y baguettes',
  description: 'Despacha una entrega rápida de pan recién hecho.',

  async execute(ctx) {
    const userTag = getUserTag(ctx.senderId)
    const destino = ctx.args?.join(' ').trim() || 'al chat'

    await sendTetoReply(
      ctx,
      `🥖 *REPARTO EXPRESS:* Baguette caliente despachada rumbo a *${destino}* por orden de @${userTag}.`
    )
  }
}
