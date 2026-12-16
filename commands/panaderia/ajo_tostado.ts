import type { BotCommand } from '../../src/types/teto.js'
import { getUserTag, sendTetoReply } from '../../src/utils/tetoPanUtils.js'

export const ajoTostadoCommand: BotCommand = {
  name: 'ajo_tostado',
  aliases: ['pan_ajito', 'condimento_diente', 'pan_ajo'],
  category: 'Panadería, trigo y baguettes',
  description: 'Prepara pan de ajo aromático con mantequilla y perejil.',

  async execute(ctx) {
    const userTag = getUserTag(ctx.senderId)

    await sendTetoReply(
      ctx,
      `🥖 *PAN DE AJO:* Barra tostada con mantequilla de ajo y perejil picado lista, @${userTag}. ¡Huelemos a panadería de verdad!`
    )
  }
}
