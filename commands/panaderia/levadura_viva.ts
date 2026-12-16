import type { BotCommand } from '../../src/types/teto.js'
import { getUserTag, sendTetoReply } from '../../src/utils/tetoPanUtils.js'

export const levaduraVivaCommand: BotCommand = {
  name: 'levadura_viva',
  aliases: ['fermento_act', 'burbuja_masa', 'activa_levadura'],
  category: 'Panadería, trigo y baguettes',
  description: 'Activa y revisa el fermento rápido de la masa.',

  async execute(ctx) {
    const userTag = getUserTag(ctx.senderId)
    const actividad = Math.floor(Math.random() * 25) + 75

    await sendTetoReply(
      ctx,
      [
        '🥖 *FERMENTO EN MARCHA*',
        `• *Actividad:* \`${actividad}%\``,
        `• *Estado:* Burbujas activas y masa despertando`,
        `🌀 ¡Paciencia con el levado, @${userTag}! Apurar la masa sale mal.`
      ].join('\n')
    )
  }
}
