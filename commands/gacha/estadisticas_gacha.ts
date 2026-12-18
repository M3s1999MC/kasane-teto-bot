import type { BotCommand } from '../../src/types/teto.js'
import {
  GACHA_POOL,
  getGachaUserTag,
  getUserGachaState,
  sendGachaMessage
} from '../../src/utils/tetoGacha.js'

export const estadisticasGachaCommand: BotCommand = {
  name: 'estadisticas_gacha',
  aliases: ['stats_gacha', 'valor_coleccion', 'resumen_gacha'],
  category: 'Gacha',
  description: 'Muestra tus estadísticas, piezas por origen y valor estimado de colección.',

  async execute(ctx) {
    const userTag = getGachaUserTag(ctx.senderId)
    const gacha = getUserGachaState(ctx)

    let totalPiezas = 0
    let valorEstimado = 0
    let legendarios = 0
    let synthPiezas = 0

    for (const item of GACHA_POOL) {
      const count = gacha.coleccion[item.id] || 0
      if (count <= 0) continue
      totalPiezas += count
      valorEstimado += count * item.valorBaguettes
      if (item.rareza === 'Legendario') legendarios += count
      if (item.origen === 'UTAU' || item.origen === 'VOCALOID' || item.origen === 'Híbrido') {
        synthPiezas += count
      }
    }

    await sendGachaMessage(
      ctx,
      [
        `📊 *ESTADÍSTICAS GACHA · @${userTag}*`,
        `• *Tiradas realizadas:* \`${gacha.tiradas}\``,
        `• *Total de piezas:* \`${totalPiezas}\` · *Legendarios:* \`${legendarios}\``,
        `• *Piezas Teto / UTAU / Vocaloid:* \`${synthPiezas}\``,
        `• *Valor estimado:* \`${valorEstimado} baguettes\``
      ].join('\n')
    )
  }
}
