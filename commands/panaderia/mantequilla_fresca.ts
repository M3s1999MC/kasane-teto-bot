import type { BotCommand } from '../../src/types/teto.js'
import { getUserTag, pickRandom, sendTetoReply } from '../../src/utils/tetoPanUtils.js'

const VARIANTES_MANTEQUILLA = [
  'Mantequilla con sal en escamas',
  'Mantequilla dulce a punto pomada',
  'Mantequilla con toque de hierbas suaves'
] as const

export const mantequillaFrescaCommand: BotCommand = {
  name: 'mantequilla_fresca',
  aliases: ['crema_untable', 'bloque_lacteo', 'mantequilla'],
  category: 'Panadería, trigo y baguettes',
  description: 'Sirve mantequilla fresca para acompañar el pan.',

  async execute(ctx) {
    const userTag = getUserTag(ctx.senderId)
    const tipo = pickRandom(VARIANTES_MANTEQUILLA)

    await sendTetoReply(
      ctx,
      `🥖 *MANTEQUILLA FRESCA:* Te dejé *${tipo}* junto a la barra, @${userTag}.`
    )
  }
}
