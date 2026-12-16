import type { BotCommand } from '../../src/types/teto.js'
import { getUserTag, sendTetoReply } from '../../src/utils/tetoPanUtils.js'

export const enfriamientoRejillaCommand: BotCommand = {
  name: 'enfriamiento_rejilla',
  aliases: ['reposo_fresco', 'aire_barra', 'rejilla_pan'],
  category: 'Panadería, trigo y baguettes',
  description: 'Pasa los panes a la rejilla para que respiren y asienten su miga.',

  async execute(ctx) {
    const userTag = getUserTag(ctx.senderId)

    await sendTetoReply(
      ctx,
      `🥖 *REPOSO EN REJILLA:* Piezas acomodadas para enfriar parejas y evitar humedad en la base, @${userTag}.`
    )
  }
}
