import type { BotCommand } from '../../src/types/teto.js'
import { getUserTag, sendTetoReply } from '../../src/utils/tetoPanUtils.js'

export const fiestaBaguettesCommand: BotCommand = {
  name: 'fiesta_baguettes',
  aliases: ['banquete_pan', 'festival_masa', 'banquete'],
  category: 'Panadería, trigo y baguettes',
  description: 'Organiza una comilona festiva de baguettes en el chat.',

  async execute(ctx) {
    const userTag = getUserTag(ctx.senderId)

    await sendTetoReply(
      ctx,
      `🥖 *¡FESTIVAL DE BAGUETTES!* @${userTag} puso la mesa llena de barras crujientes para todo el chat. 🌀 ¡A comer antes de que se enfríen!`
    )
  }
}
