import type { BotCommand } from '../../src/types/teto.js'
import { getUserTag, sendTetoReply } from '../../src/utils/tetoPanUtils.js'

export const rebanadaTetoCommand: BotCommand = {
  name: 'rebanada_teto',
  aliases: ['tajada_pan', 'rodaja_barra', 'cortar_pan'],
  category: 'Panadería, trigo y baguettes',
  description: 'Corta una rebanada rápida de baguette.',

  async execute(ctx) {
    const userTag = getUserTag(ctx.senderId)
    const grosor = (Math.random() * 1.4 + 1.2).toFixed(1)

    await sendTetoReply(
      ctx,
      `🥖 *REBANADA LISTA:* Corté una rodaja de \`${grosor} cm\` para ti, @${userTag}. ¡Hmph, no digas que no te atiendo!`
    )
  }
}
