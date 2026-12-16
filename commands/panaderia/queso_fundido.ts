import type { BotCommand } from '../../src/types/teto.js'
import { getUserTag, pickRandom, sendTetoReply } from '../../src/utils/tetoPanUtils.js'

const QUESOS = [
  'Cheddar añejo gratinado',
  'Mozzarella hilada y burbujeante',
  'Gouda suave derretido'
] as const

export const quesoFundidoCommand: BotCommand = {
  name: 'queso_fundido',
  aliases: ['laminado_queso', 'gratin_pan', 'queso_pan'],
  category: 'Panadería, trigo y baguettes',
  description: 'Derrite queso sobre la masa o rebanada tibia.',

  async execute(ctx) {
    const userTag = getUserTag(ctx.senderId)
    const queso = pickRandom(QUESOS)

    await sendTetoReply(
      ctx,
      `🥖 *QUESO FUNDIDO:* *${queso}* recién salido del gratinador para ti, @${userTag}.`
    )
  }
}
