import type { BotCommand } from '../../src/types/teto.js'
import { getUserTag, sendTetoReply } from '../../src/utils/tetoPanUtils.js'

export const canastaCalienteCommand: BotCommand = {
  name: 'canasta_caliente',
  aliases: ['cesto_mimbre', 'pan_recien', 'cesta_caliente'],
  category: 'Panadería, trigo y baguettes',
  description: 'Guarda y muestra las barras recién salidas del horno.',

  async execute(ctx) {
    const userTag = getUserTag(ctx.senderId)
    const piezas = Math.floor(Math.random() * 9) + 3

    await sendTetoReply(
      ctx,
      [
        '🥖 *CANASTA CALIENTE*',
        `• *Barras recién salidas:* \`${piezas}\``,
        '• *Temperatura:* Tibias y listas para servir',
        `🌀 ¡No te las lleves todas sin avisar, @${userTag}!`
      ].join('\n')
    )
  }
}
