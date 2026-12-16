import type { BotCommand } from '../../src/types/teto.js'
import { getUserTag, sendTetoReply } from '../../src/utils/tetoPanUtils.js'

export const briocheSuaveCommand: BotCommand = {
  name: 'brioche_suave',
  aliases: ['bollo_manteca', 'dulce_tierno', 'brioche'],
  category: 'Panadería, trigo y baguettes',
  description: 'Hornea un brioche esponjoso y ligeramente dulce.',

  async execute(ctx) {
    const userTag = getUserTag(ctx.senderId)

    await sendTetoReply(
      ctx,
      `🥖 *BRIOCHE SUAVE:* Bollo dorado y tierno recién salido del molde, @${userTag}. 🌀`
    )
  }
}
