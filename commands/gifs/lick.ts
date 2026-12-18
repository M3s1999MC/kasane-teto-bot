import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const lickCommand: BotCommand = {
  name: 'lick',
  aliases: ['lamer', 'lamida', 'lame'],
  category: 'GIFs · Golpes y bromas',
  description: 'Lame a alguien en broma.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'lick',
      soloText: '👅 @{actor} lame el borde de una galleta.',
      targetText: '👅 @{actor} lame en broma a @{target}.',
      fallbackGifUrls: []
    })
  }
}
