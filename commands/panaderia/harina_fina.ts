import type { BotCommand } from '../../src/types/teto.js'
import { getUserTag, sendTetoReply } from '../../src/utils/tetoPanUtils.js'

export const harinaFinaCommand: BotCommand = {
  name: 'harina_fina',
  aliases: ['polvo_trigo', 'saco_blanco', 'stock_harina'],
  category: 'Panadería, trigo y baguettes',
  description: 'Consulta el estado del inventario de harina de trigo.',

  async execute(ctx) {
    const userTag = getUserTag(ctx.senderId)
    const sacos = Math.floor(Math.random() * 18) + 4
    const fuerza = ['W280 (fuerza)', 'W220 (panadera)', 'W310 (gran fuerza)'][sacos % 3]!

    await sendTetoReply(
      ctx,
      [
        '🥖 *ALMACÉN DE HARINA*',
        `• *Sacos disponibles:* \`${sacos}\``,
        `• *Tipo de harina:* \`${fuerza}\``,
        `🌀 Mantén los sacos secos, @${userTag}, o te quedas sin baguettes.`
      ].join('\n')
    )
  }
}
