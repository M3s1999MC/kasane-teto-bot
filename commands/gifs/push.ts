import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const pushCommand: BotCommand = {
  name: 'push',
  aliases: ['empujar', 'empujon', 'empuja'],
  category: 'GIFs · Golpes y bromas',
  description: 'Empuja a alguien en broma.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'push',
      soloText: '🌀 @{actor} empuja la puerta de la panadería.',
      targetText: '🌀 @{actor} empuja en broma a @{target}.',
      fallbackGifUrls: []
    })
  }
}
