import type { BotCommand } from '../../src/types/teto.js'
import { getUserTag, sendTetoReply } from '../../src/utils/tetoPanUtils.js'

export const cataPanCommand: BotCommand = {
  name: 'cata_pan',
  aliases: ['prueba_migas', 'degusta_barra', 'evaluar_pan'],
  category: 'Panadería, trigo y baguettes',
  description: 'Califica aroma, corteza y miga de una pieza.',

  async execute(ctx) {
    const userTag = getUserTag(ctx.senderId)
    const puntaje = (Math.random() * 1.4 + 8.5).toFixed(1)

    await sendTetoReply(
      ctx,
      [
        '🥖 *CATA DE PANADERÍA*',
        `• *Calificación:* \`${puntaje} / 10\``,
        '• *Notas:* Aroma tostado limpio y mordida equilibrada',
        `🌀 Veredicto de @${userTag}: aprobado.`
      ].join('\n')
    )
  }
}
