import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const stepCommand: BotCommand = {
  name: 'step',
  aliases: ['pisar', 'pisoton', 'pisa'],
  category: 'GIFs · Golpes y bromas',
  description: 'Pisa a alguien en broma.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'step',
      soloText: '👢 @{actor} pisa una miga en el suelo.',
      targetText: '👢 @{actor} pisa en broma a @{target}.',
      fallbackGifUrls: []
    })
  }
}
