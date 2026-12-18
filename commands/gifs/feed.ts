import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const feedCommand: BotCommand = {
  name: 'feed',
  aliases: ['alimentar', 'dar_comer', 'convidar_comida'],
  category: 'GIFs · Cariño y afecto',
  description: 'Dale de comer a alguien.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'feed',
      soloText: '🥖 @{actor} se sirve un buen bocado sin compartir.',
      targetText: '🥖 @{actor} le da de comer a @{target}. ¡Abre bien!',
      fallbackGifUrls: []
    })
  }
}
