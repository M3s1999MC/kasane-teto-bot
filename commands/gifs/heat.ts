import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const heatCommand: BotCommand = {
  name: 'heat',
  aliases: ['calor', 'bochorno', 'acalorado'],
  category: 'GIFs · Del día a día',
  description: 'Muestra que tienes mucho calor.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'heat',
      soloText: '🥵 @{actor} se muere de calor cerca del horno.',
      targetText: '🥵 @{actor} tiene calor junto a @{target}.',
      fallbackGifUrls: []
    })
  }
}
