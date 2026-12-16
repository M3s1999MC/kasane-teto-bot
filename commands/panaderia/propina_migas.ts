import type { BotCommand } from '../../src/types/teto.js'
import { getUserTag, sendTetoReply } from '../../src/utils/tetoPanUtils.js'

export const propinaMigasCommand: BotCommand = {
  name: 'propina_migas',
  aliases: ['extra_hornero', 'agradecimiento_pan', 'propina_pan'],
  category: 'Panadería, trigo y baguettes',
  description: 'Deja una propina simbólica de agradecimiento en la panadería.',

  async execute(ctx) {
    const userTag = getUserTag(ctx.senderId)

    await sendTetoReply(
      ctx,
      `🥖 *PROPINA RECIBIDA:* ¡Hmph! Gracias por el detalle, @${userTag}... igual me lo guardo para más harina.`
    )
  }
}
