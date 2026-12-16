import type { BotCommand } from '../../src/types/teto.js'
import { getUserTag, sendTetoReply } from '../../src/utils/tetoPanUtils.js'

export const pedidoMadrugadaCommand: BotCommand = {
  name: 'pedido_madrugada',
  aliases: ['encargo_alba', 'turno_temprano', 'encargo_pan'],
  category: 'Panadería, trigo y baguettes',
  description: 'Programa un pedido de pan para la primera hornada del día.',

  async execute(ctx) {
    const userTag = getUserTag(ctx.senderId)
    const detalle = ctx.args?.join(' ').trim() || '2 baguettes clásicas'

    await sendTetoReply(
      ctx,
      `🥖 *ENCARGO DE MADRUGADA:* Anotado *${detalle}* para el primer horno, @${userTag}.`
    )
  }
}
