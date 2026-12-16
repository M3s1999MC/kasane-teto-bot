import type { BotCommand } from '../../src/types/teto.js'
import { getUserTag, sendTetoReply } from '../../src/utils/tetoPanUtils.js'

export const vitrinapanDiaCommand: BotCommand = {
  name: 'vitrinapan_dia',
  aliases: ['mostrador_hoy', 'escaparate_pan', 'vitrina_pan'],
  category: 'Panadería, trigo y baguettes',
  description: 'Muestra los panes destacados del día en la vitrina.',

  async execute(ctx) {
    const userTag = getUserTag(ctx.senderId)

    await sendTetoReply(
      ctx,
      [
        '🥖 *VITRINA DEL DÍA · TETO*',
        '1. Baguette tradicional crujiente',
        '2. Brioche suave recién horneado',
        '3. Focaccia al romero y sal gruesa',
        `🌀 ¿Cuál se te antoja hoy, @${userTag}?`
      ].join('\n')
    )
  }
}
