import type { BotCommand } from '../../src/types/teto.js'
import { getUserTag, sendTetoReply } from '../../src/utils/tetoPanUtils.js'

export const croissantHojaCommand: BotCommand = {
  name: 'croissant_hoja',
  aliases: ['media_luna', 'hojaldre_fino', 'croissant'],
  category: 'Panadería, trigo y baguettes',
  description: 'Arma y hornea croissants de hojaldre en capas.',

  async execute(ctx) {
    const userTag = getUserTag(ctx.senderId)

    await sendTetoReply(
      ctx,
      `🥖 *CROISSANT EN CAPAS:* Hojaldre crujiente por fuera y alveolado por dentro listo, @${userTag}.`
    )
  }
}
