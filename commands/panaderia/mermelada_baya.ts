import type { BotCommand } from '../../src/types/teto.js'
import { getUserTag, pickRandom, sendTetoReply } from '../../src/utils/tetoPanUtils.js'

const SABORES_BAYA = [
  'Fresa silvestre',
  'Frambuesa roja',
  'Mora y arándano'
] as const

export const mermeladaBayaCommand: BotCommand = {
  name: 'mermelada_baya',
  aliases: ['dulce_frutal', 'tarro_fresa', 'mermelada'],
  category: 'Panadería, trigo y baguettes',
  description: 'Unta mermelada de frutos rojos sobre el pan.',

  async execute(ctx) {
    const userTag = getUserTag(ctx.senderId)
    const sabor = pickRandom(SABORES_BAYA)

    await sendTetoReply(
      ctx,
      `🥖 *MERMELADA DE BAYA:* Un toque de *${sabor}* sobre la rebanada, @${userTag}. 🌀`
    )
  }
}
