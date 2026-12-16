import type { BotCommand } from '../../src/types/teto.js'
import { getUserTag, sendTetoReply } from '../../src/utils/tetoPanUtils.js'

export const cintaPanaderaCommand: BotCommand = {
  name: 'cinta_panadera',
  aliases: ['lazo_caja', 'cierre_orden', 'lazo_pan'],
  category: 'Panadería, trigo y baguettes',
  description: 'Añade un cierre decorativo al empaque del pedido.',

  async execute(ctx) {
    const userTag = getUserTag(ctx.senderId)

    await sendTetoReply(
      ctx,
      `🥖 *CINTA PANADERA:* Paquete cerrado con un lazo rojo estilo Teto para ti, @${userTag}. 🌀`
    )
  }
}
