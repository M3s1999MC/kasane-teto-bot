import type { BotCommand } from '../../src/types/teto.js'
import { getUserTag, pickRandom, sendTetoReply } from '../../src/utils/tetoPanUtils.js'

const TEMP_ESTADOS = [
  { temp: '245 °C', estado: 'Punto ideal para corteza crujiente' },
  { temp: '220 °C', estado: 'Estable para horneado parejo' },
  { temp: '260 °C', estado: '¡Al rojo vivo! Vigila que no se arrebate' }
] as const

export const hornoCalienteCommand: BotCommand = {
  name: 'horno_caliente',
  aliases: ['brasa_pan', 'calor_masa', 'temp_horno'],
  category: 'Panadería, trigo y baguettes',
  description: 'Revisa la temperatura actual del horno y el punto de cocción.',

  async execute(ctx) {
    const userTag = getUserTag(ctx.senderId)
    const lectura = pickRandom(TEMP_ESTADOS)

    await sendTetoReply(
      ctx,
      [
        '🥖 *HORNO DE KASANE TETO*',
        `• *Temperatura:* \`${lectura.temp}\``,
        `• *Estado:* ${lectura.estado}`,
        `🌀 ¡No metas la mano sin guantes, @${userTag}!`
      ].join('\n')
    )
  }
}
