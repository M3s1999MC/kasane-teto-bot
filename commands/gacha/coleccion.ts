import type { BotCommand } from '../../src/types/teto.js'
import {
  GACHA_POOL,
  getGachaUserTag,
  getUserGachaState,
  sendGachaMessage
} from '../../src/utils/tetoGacha.js'

export const coleccionCommand: BotCommand = {
  name: 'coleccion',
  aliases: ['mi_gacha', 'album_teto', 'inventario_gacha'],
  category: 'Gacha',
  description: 'Muestra tu colección gacha (puedes filtrar por origen o rareza).',

  async execute(ctx) {
    const userTag = getGachaUserTag(ctx.senderId)
    const gacha = getUserGachaState(ctx)
    const arg = (ctx.rawArgs || '')
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')

    const owned = GACHA_POOL.filter(item => {
      if ((gacha.coleccion[item.id] || 0) <= 0) return false
      if (!arg) return true
      const origenNorm = item.origen
        .toLowerCase()
        .normalize('NFD')
        .replace(/\p{Diacritic}/gu, '')
      const rarezaNorm = item.rareza
        .toLowerCase()
        .normalize('NFD')
        .replace(/\p{Diacritic}/gu, '')
      return origenNorm.includes(arg) || rarezaNorm.includes(arg)
    })

    if (owned.length === 0) {
      await sendGachaMessage(
        ctx,
        arg
          ? `🥖 No tienes piezas que coincidan con \`${ctx.rawArgs?.trim()}\`, @${userTag}.`
          : `🥖 Aún no tienes piezas en tu colección gacha, @${userTag}. Usa \`#tirada\` para empezar.`
      )
      return
    }

    const lines = owned.map(
      item =>
        `• *${item.nombre}* [\`${item.origen}\` · \`${item.rareza}\`] — \`x${gacha.coleccion[item.id]}\``
    )

    await sendGachaMessage(
      ctx,
      [
        `🌀 *COLECCIÓN GACHA DE @${userTag}*${arg ? ` · *Filtro:* \`${ctx.rawArgs?.trim()}\`` : ''}`,
        `• *Mostrando:* \`${owned.length}\` · *Tiradas:* \`${gacha.tiradas}\``,
        ...lines
      ].join('\n')
    )
  }
}
