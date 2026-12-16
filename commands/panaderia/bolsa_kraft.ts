import type { BotCommand } from '../../src/types/teto.js'
import { getUserTag, sendTetoReply } from '../../src/utils/tetoPanUtils.js'

export const bolsaKraftCommand: BotCommand = {
  name: 'bolsa_kraft',
  aliases: ['papel_pan', 'empaque_funda', 'bolsa_pan'],
  category: 'Panadería, trigo y baguettes',
  description: 'Empaca el pedido en una bolsa de papel kraft.',

  async execute(ctx) {
    const userTag = getUserTag(ctx.senderId)

    await sendTetoReply(
      ctx,
      `🥖 *BOLSA KRAFT:* Pedido empacado en papel respirable para conservar la corteza, @${userTag}.`
    )
  }
}
