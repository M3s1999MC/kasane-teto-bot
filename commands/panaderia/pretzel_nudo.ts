import type { BotCommand } from '../../src/types/teto.js'
import { getUserTag, sendTetoReply } from '../../src/utils/tetoPanUtils.js'

export const pretzelNudoCommand: BotCommand = {
  name: 'pretzel_nudo',
  aliases: ['lazo_salado', 'rosca_horno', 'pretzel'],
  category: 'Panadería, trigo y baguettes',
  description: 'Hornea pretzels trenzados de corteza oscura y salada.',

  async execute(ctx) {
    const userTag = getUserTag(ctx.senderId)

    await sendTetoReply(
      ctx,
      `🥖 *PRETZEL TRENZADO:* Nudo horneado con brillo caoba y sal gruesa listo, @${userTag}. 🌀`
    )
  }
}
