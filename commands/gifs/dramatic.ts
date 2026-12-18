import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const dramaticCommand: BotCommand = {
  name: 'dramatic',
  aliases: ['drama', 'dramatico', 'novela'],
  category: 'GIFs · Tristeza, enojo y miedo',
  description: 'Haz un drama teatral.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'dramatic',
      soloText: '🎭 @{actor} arma un drama digno de escenario.',
      targetText: '🎭 @{actor} le hace un drama teatral a @{target}.',
      fallbackGifUrls: []
    })
  }
}
