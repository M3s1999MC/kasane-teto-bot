import type { BotCommand } from '../../src/types/teto.js'
import { getUserTag, sendTetoReply } from '../../src/utils/tetoPanUtils.js'

export const almacenSacosCommand: BotCommand = {
  name: 'almacen_sacos',
  aliases: ['bodega_harina', 'estante_grano', 'bodega_pan'],
  category: 'Panadería, trigo y baguettes',
  description: 'Revisa cuántos sacos y reservas quedan en la bodega.',

  async execute(ctx) {
    const userTag = getUserTag(ctx.senderId)
    const sacos = Math.floor(Math.random() * 25) + 10

    await sendTetoReply(
      ctx,
      `🥖 *BODEGA DE PANADERÍA:* Quedan \`${sacos}\` sacos apilados en orden, @${userTag}.`
    )
  }
}
