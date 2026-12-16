import type { BotCommand } from '../../src/types/teto.js'
import { getUserTag, sendTetoReply } from '../../src/utils/tetoPanUtils.js'

export const centenoOscuroCommand: BotCommand = {
  name: 'centeno_oscuro',
  aliases: ['grano_negro', 'hogaza_densa', 'pan_centeno'],
  category: 'Panadería, trigo y baguettes',
  description: 'Hornea una hogaza rústica de centeno oscuro.',

  async execute(ctx) {
    const userTag = getUserTag(ctx.senderId)

    await sendTetoReply(
      ctx,
      `🥖 *CENTENO OSCURO:* Hogaza densa de sabor profundo y corteza firme horneada, @${userTag}. 🌀`
    )
  }
}
