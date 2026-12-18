import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const biteCommand: BotCommand = {
  name: 'bite',
  aliases: ['morder', 'mordisco', 'muerde'],
  category: 'GIFs · Golpes y bromas',
  description: 'Muerde a alguien en broma.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'bite',
      soloText: '🦷 @{actor} le da un mordisco a una baguette.',
      targetText: '🦷 *¡Ñam!* @{actor} muerde en broma a @{target}.',
      fallbackGifUrls: []
    })
  }
}
