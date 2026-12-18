import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const slapCommand: BotCommand = {
  name: 'slap',
  aliases: ['bofetada', 'golpear', 'cachetada'],
  category: 'GIFs · Golpes y bromas',
  description: 'Dale una bofetada amistosa en broma a alguien.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'slap',
      soloText: '✋ @{actor} se sacude las manos.',
      targetText: '✋ @{actor} le da una bofetada en broma a @{target}.',
      fallbackGifUrls: []
    })
  }
}
