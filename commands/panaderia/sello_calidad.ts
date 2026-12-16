import type { BotCommand } from '../../src/types/teto.js'
import { getUserTag, sendTetoReply } from '../../src/utils/tetoPanUtils.js'

export const selloCalidadCommand: BotCommand = {
  name: 'sello_calidad',
  aliases: ['marca_teto', 'timbre_barra', 'sello_pan'],
  category: 'Panadería, trigo y baguettes',
  description: 'Marca una barra con el sello de aprobación de Kasane Teto.',

  async execute(ctx) {
    const userTag = getUserTag(ctx.senderId)

    await sendTetoReply(
      ctx,
      `🥖 *SELLO TETO [✓]:* Pieza inspeccionada y aprobada, @${userTag}. ¡Hmph, hoy sí salió decente!`
    )
  }
}
