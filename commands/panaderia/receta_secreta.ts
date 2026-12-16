import type { BotCommand } from '../../src/types/teto.js'
import { getUserTag, pickRandom, sendTetoReply } from '../../src/utils/tetoPanUtils.js'

const RECETAS = [
  'Baguette clásica: 100% harina panadera, 72% agua fría, 2% sal y fermentación lenta',
  'Focaccia tierna: 80% hidratación, reposo en frío 24 h y abundante aceite de oliva',
  'Brioche de Teto: harina de fuerza, mantequilla blanda, huevo y un toque de vainilla'
] as const

export const recetaSecretaCommand: BotCommand = {
  name: 'receta_secreta',
  aliases: ['formula_teto', 'libro_masa', 'formula_pan'],
  category: 'Panadería, trigo y baguettes',
  description: 'Muestra una fórmula o receta de panadería.',

  async execute(ctx) {
    const userTag = getUserTag(ctx.senderId)
    const receta = pickRandom(RECETAS)

    await sendTetoReply(
      ctx,
      `🥖 *LIBRO DE MASA:* ${receta}, @${userTag}. ¡No la andes divulgando por ahí!`
    )
  }
}
