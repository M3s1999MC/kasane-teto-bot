import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const patearCommand: BotCommand = {
  name: 'patear',
  aliases: ['patada', 'pateo', 'patadon'],
  category: 'GIFs · Golpes y bromas',
  description: 'Dale una patada amistosa en broma a alguien.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'patear',
      soloText: '🦶 @{actor} patea una lata imaginaria.',
      targetText: '🦶 @{actor} le da una patada en broma a @{target}.',
      fallbackGifUrls: []
    })
  }
}
