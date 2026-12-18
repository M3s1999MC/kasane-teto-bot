import type { BotCommand } from '../../src/types/teto.js'
import {
  getGachaUserTag,
  getUserGachaState,
  rollGachaItem,
  sendGachaMessage
} from '../../src/utils/tetoGacha.js'

const MULTI_COUNT = 5

export const tiradaMultiCommand: BotCommand = {
  name: 'tirada_multi',
  aliases: ['multi_gacha', 'gacha5', 'tirada5'],
  category: 'Gacha',
  description: 'Realiza 5 tiradas de gacha de una sola vez.',

  async execute(ctx) {
    const userTag = getGachaUserTag(ctx.senderId)
    const gacha = getUserGachaState(ctx)
    const lines: string[] = []

    for (let i = 0; i < MULTI_COUNT; i += 1) {
      const item = rollGachaItem()
      gacha.tiradas += 1
      gacha.coleccion[item.id] = (gacha.coleccion[item.id] || 0) + 1
      lines.push(`${i + 1}. *${item.nombre}* [\`${item.origen}\` · \`${item.rareza}\`]`)
    }

    gacha.ultimaTiradaAt = new Date().toISOString()

    await sendGachaMessage(
      ctx,
      [
        `🌀 *MULTI-TIRADA x${MULTI_COUNT} · @${userTag}*`,
        ...lines,
        `🥖 *Tiradas acumuladas:* \`${gacha.tiradas}\``
      ].join('\n')
    )
  }
}
