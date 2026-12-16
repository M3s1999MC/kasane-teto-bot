import type { BotCommand } from '../../src/types/teto.js'
import { getUserTag, pickRandom, sendTetoReply } from '../../src/utils/tetoPanUtils.js'

const ESTADO_MIGA = [
  { suavidad: 'Esponjosa', detalle: 'Alveolado aireado y humedad equilibrada' },
  { suavidad: 'Tierna', detalle: 'Suave al tacto sin apelmazarse' },
  { suavidad: 'Compacta', detalle: 'Más densa de lo normal; revisa fermentación' }
] as const

export const migaTiernaCommand: BotCommand = {
  name: 'miga_tierna',
  aliases: ['centro_blando', 'corazon_pan', 'alveolo_pan'],
  category: 'Panadería, trigo y baguettes',
  description: 'Revisa la suavidad y estructura interior de la miga.',

  async execute(ctx) {
    const userTag = getUserTag(ctx.senderId)
    const miga = pickRandom(ESTADO_MIGA)

    await sendTetoReply(
      ctx,
      [
        '🥖 *CORAZÓN DE LA BARRA*',
        `• *Textura:* \`${miga.suavidad}\``,
        `• *Detalle:* ${miga.detalle}`,
        `🌀 ¡No aplastes el centro, @${userTag}, que la miga se resiente!`
      ].join('\n')
    )
  }
}
