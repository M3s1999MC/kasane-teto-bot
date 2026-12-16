import type { BotCommand } from '../../src/types/teto.js'
import { getUserTag, sendTetoReply } from '../../src/utils/tetoPanUtils.js'

export const bolilloCrujienteCommand: BotCommand = {
  name: 'bolillo_crujiente',
  aliases: ['pan_diario', 'pieza_rapida', 'bolillo'],
  category: 'Panadería, trigo y baguettes',
  description: 'Saca una tanda rápida de pan diario crujiente.',

  async execute(ctx) {
    const userTag = getUserTag(ctx.senderId)

    await sendTetoReply(
      ctx,
      `🥖 *PAN DIARIO:* Tanda recién horneada lista para el día, @${userTag}.`
    )
  }
}
