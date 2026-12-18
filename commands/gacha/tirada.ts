import type { BotCommand } from '../../src/types/teto.js'
import {
  getGachaUserTag,
  getUserGachaState,
  rollGachaItem,
  sendGachaMessage,
  type GachaOrigin
} from '../../src/utils/tetoGacha.js'

const RARITY_BADGE: Record<string, string> = {
  Común: '🥖',
  Raro: '✨',
  Épico: '🌀',
  Legendario: '👑'
}

function parseOriginFilter(raw: string): GachaOrigin | undefined {
  const clean = raw
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')

  if (clean === 'utau') return 'UTAU'
  if (clean === 'vocaloid') return 'VOCALOID'
  if (clean === 'panaderia' || clean === 'pan') return 'Panadería'
  if (clean === 'hibrido' || clean === 'teto') return 'Híbrido'
  return undefined
}

export const tiradaCommand: BotCommand = {
  name: 'tirada',
  aliases: ['gacha', 'girar_gacha', 'roll_teto'],
  category: 'Gacha',
  description: 'Realiza una tirada en el gacha (opcional: utau, vocaloid, panaderia, hibrido).',

  async execute(ctx) {
    const userTag = getGachaUserTag(ctx.senderId)
    const gacha = getUserGachaState(ctx)
    const filter = parseOriginFilter(ctx.rawArgs || '')
    const item = rollGachaItem(filter)

    gacha.tiradas += 1
    gacha.coleccion[item.id] = (gacha.coleccion[item.id] || 0) + 1
    gacha.ultimaTiradaAt = new Date().toISOString()

    const badge = RARITY_BADGE[item.rareza] || '🥖'
    const cantidad = gacha.coleccion[item.id]

    await sendGachaMessage(
      ctx,
      [
        `${badge} *GACHA DE KASANE TETO*${filter ? ` · *Filtro:* \`${filter}\`` : ''}`,
        `• *Jugador:* @${userTag}`,
        `• *Obtuviste:* *${item.nombre}*`,
        `• *Origen:* \`${item.origen}\` · *Rareza:* \`${item.rareza}\``,
        `• *Tasación:* \`${item.valorBaguettes} baguettes\` · *En colección:* \`x${cantidad}\``,
        `• *Tirada total #${gacha.tiradas}*`,
        '🌀 ¡Hmph, no te acostumbres a la suerte del horno!'
      ].join('\n')
    )
  }
}
