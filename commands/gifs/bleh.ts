import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const blehCommand: BotCommand = {
  name: 'bleh',
  aliases: ['lengua', 'sacar_lengua', 'mofa'],
  category: 'GIFs · Timidez y miradas',
  description: 'Saca la lengua en broma.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'bleh',
      soloText: '😛 @{actor} saca la lengua sin remordimientos.',
      targetText: '😛 @{actor} le saca la lengua a @{target}.',
      fallbackGifUrls: []
    })
  }
}
