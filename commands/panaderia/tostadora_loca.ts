import type { BotCommand } from '../../src/types/teto.js'
import { getUserTag, pickRandom, sendTetoReply } from '../../src/utils/tetoPanUtils.js'

const RESULTADOS_TOSTADO = [
  'Dorado perfecto nivel 4/5: crujiente sin un rastro de humo',
  'Nivel 5/5: al borde del chamuscado pero todavía salvable',
  '¡Salto de resorte inesperado! Casi sale volando de la tostadora'
] as const

export const tostadoraLocaCommand: BotCommand = {
  name: 'tostadora_loca',
  aliases: ['dorador_expr', 'chispa_tostada', 'tostar_pan'],
  category: 'Panadería, trigo y baguettes',
  description: 'Tuesta pan al límite del chamuscado con resultado impredecible.',

  async execute(ctx) {
    const userTag = getUserTag(ctx.senderId)
    const res = pickRandom(RESULTADOS_TOSTADO)

    await sendTetoReply(ctx, `🥖 *TOSTADORA LOCA:* ${res}, @${userTag}. 🌀`)
  }
}
