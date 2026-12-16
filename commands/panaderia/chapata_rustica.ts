import type { BotCommand } from '../../src/types/teto.js'
import { getUserTag, sendTetoReply } from '../../src/utils/tetoPanUtils.js'

export const chapataRusticaCommand: BotCommand = {
  name: 'chapata_rustica',
  aliases: ['pan_alveolos', 'barra_ancha', 'chapata'],
  category: 'Panadería, trigo y baguettes',
  description: 'Hornea una chapata rústica con grandes burbujas internas.',

  async execute(ctx) {
    const userTag = getUserTag(ctx.senderId)

    await sendTetoReply(
      ctx,
      `🥖 *CHAPATA RÚSTICA:* Barra ancha de alta hidratación con alveolos abiertos lista, @${userTag}.`
    )
  }
}
