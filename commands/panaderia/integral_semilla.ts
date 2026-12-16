import type { BotCommand } from '../../src/types/teto.js'
import { getUserTag, sendTetoReply } from '../../src/utils/tetoPanUtils.js'

export const integralSemillaCommand: BotCommand = {
  name: 'integral_semilla',
  aliases: ['fibra_grano', 'pipa_lino', 'pan_integral'],
  category: 'Panadería, trigo y baguettes',
  description: 'Prepara una barra integral cargada de semillas.',

  async execute(ctx) {
    const userTag = getUserTag(ctx.senderId)

    await sendTetoReply(
      ctx,
      `🥖 *INTEGRAL CON SEMILLAS:* Barra con lino, girasol y ajonjolí recién horneada, @${userTag}.`
    )
  }
}
