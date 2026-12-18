import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const kissCommand: BotCommand = {
  name: 'kiss',
  aliases: ['besar', 'beso', 'besito'],
  category: 'GIFs · Cariño y afecto',
  description: 'Besa a alguien.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'kiss',
      soloText: '🌀 @{actor} manda un beso al aire. ¡Hmph!',
      targetText: '🌀 @{actor} le da un beso a @{target}.',
      fallbackGifUrls: []
    })
  }
}
