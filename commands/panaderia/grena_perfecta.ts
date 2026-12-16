import type { BotCommand } from '../../src/types/teto.js'
import { getUserTag, pickRandom, sendTetoReply } from '../../src/utils/tetoPanUtils.js'

const CORTES = [
  { angulo: '30° limpio', resultado: 'Apertura pareja y labio dorado' },
  { angulo: '45° atrevido', resultado: 'Corte marcado con carácter' },
  { angulo: 'Doble espiga', resultado: 'Diseño clásico de panadería' }
] as const

export const grenaPerfectaCommand: BotCommand = {
  name: 'grena_perfecta',
  aliases: ['corte_espiga', 'rasgo_barra', 'greña_pan'],
  category: 'Panadería, trigo y baguettes',
  description: 'Evalúa el corte superior de la baguette antes y después del horno.',

  async execute(ctx) {
    const userTag = getUserTag(ctx.senderId)
    const corte = pickRandom(CORTES)

    await sendTetoReply(
      ctx,
      [
        '🥖 *REVISIÓN DE GREÑA*',
        `• *Inclinación:* \`${corte.angulo}\``,
        `• *Resultado:* ${corte.resultado}`,
        `🌀 Un buen corte evita que la barra reviente por donde no debe, @${userTag}.`
      ].join('\n')
    )
  }
}
