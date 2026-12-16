import type { BotCommand } from '../../src/types/teto.js'
import { getUserTag, sendTetoReply } from '../../src/utils/tetoPanUtils.js'

export const vaporHornoCommand: BotCommand = {
  name: 'vapor_horno',
  aliases: ['niebla_coccion', 'humedad_boveda', 'vapor_pan'],
  category: 'Panadería, trigo y baguettes',
  description: 'Inyecta vapor en la cámara de horneado para mejorar el volumen.',

  async execute(ctx) {
    const userTag = getUserTag(ctx.senderId)
    const humedad = Math.floor(Math.random() * 20) + 70

    await sendTetoReply(
      ctx,
      [
        '🥖 *INYECCIÓN DE VAPOR*',
        `• *Humedad de cámara:* \`${humedad}%\``,
        '• *Efecto:* Retrasa la costra y favorece el resorte de horno',
        `🌀 ¡Cuidado con la nube caliente, @${userTag}!`
      ].join('\n')
    )
  }
}
