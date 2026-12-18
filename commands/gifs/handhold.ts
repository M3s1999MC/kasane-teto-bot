import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const handholdCommand: BotCommand = {
  name: 'handhold',
  aliases: ['tomar-mano', 'tomar_mano', 'agarrar_mano'],
  category: 'GIFs · Cariño y afecto',
  description: 'Toma de la mano a alguien.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'handhold',
      soloText: '🌀 @{actor} entrelaza sus dedos y respira hondo.',
      targetText: '🌀 @{actor} toma de la mano a @{target}.',
      fallbackGifUrls: []
    })
  }
}
