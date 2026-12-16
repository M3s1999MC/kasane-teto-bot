import type { BotCommand } from '../../src/types/teto.js'
import { getUserTag, sendTetoReply } from '../../src/utils/tetoPanUtils.js'

export const focacciaRomeroCommand: BotCommand = {
  name: 'focaccia_romero',
  aliases: ['aceite_hierba', 'hogaza_sal', 'focaccia'],
  category: 'Panadería, trigo y baguettes',
  description: 'Prepara focaccia con aceite de oliva, sal gruesa y romero.',

  async execute(ctx) {
    const userTag = getUserTag(ctx.senderId)

    await sendTetoReply(
      ctx,
      `🥖 *FOCACCIA AL ROMERO:* Masa tierna con aceite de oliva, sal en escamas y romero fresco lista, @${userTag}.`
    )
  }
}
