import type { BotCommand } from '../../src/types/teto.js'
import { getUserTag, pickRandom, sendTetoReply } from '../../src/utils/tetoPanUtils.js'

const NIVEL_CORTEZA = [
  { nivel: '94/100', detalle: 'Dorado uniforme y *crack* limpio al partir' },
  { nivel: '81/100', detalle: 'Buen tostado en bordes, falta un toque de vapor' },
  { nivel: '68/100', detalle: 'Algo pálida; sube un poco la temperatura final' }
] as const

export const cortezaCrujienteCommand: BotCommand = {
  name: 'corteza_crujiente',
  aliases: ['costra_dorada', 'tostado_borde', 'crujido_pan'],
  category: 'Panadería, trigo y baguettes',
  description: 'Mide qué tan crujiente y dorada salió la corteza de la barra.',

  async execute(ctx) {
    const userTag = getUserTag(ctx.senderId)
    const evalPan = pickRandom(NIVEL_CORTEZA)

    await sendTetoReply(
      ctx,
      [
        '🥖 *INSPECCIÓN DE CORTEZA*',
        `• *Puntaje:* \`${evalPan.nivel}\``,
        `• *Diagnóstico:* ${evalPan.detalle}`,
        `🌀 Si suena crujiente, @${userTag}, entonces valió la pena.`
      ].join('\n')
    )
  }
}
