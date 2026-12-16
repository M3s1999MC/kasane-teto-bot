import type { BotCommand } from '../../src/types/teto.js'
import { getUserTag, sendTetoReply } from '../../src/utils/tetoPanUtils.js'

export const molinoTrigoCommand: BotCommand = {
  name: 'molino_trigo',
  aliases: ['piedra_molienda', 'grano_molido', 'molino_pan'],
  category: 'Panadería, trigo y baguettes',
  description: 'Muele grano fresco para obtener harina recién molida.',

  async execute(ctx) {
    const userTag = getUserTag(ctx.senderId)

    await sendTetoReply(
      ctx,
      `🥖 *MOLINO EN MARCHA:* Trigo molido fresco listo para tamizar, @${userTag}. 🌀`
    )
  }
}
