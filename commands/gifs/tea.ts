import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const teaCommand: BotCommand = {
  name: 'tea',
  aliases: ['te', 'té', 'taza_te'],
  category: 'GIFs · Cariño y afecto',
  description: 'Toma té con alguien o disfruta una taza.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'tea',
      soloText: '🍵 @{actor} toma un té caliente junto a una baguette.',
      targetText: '🍵 @{actor} comparte una taza de té con @{target}.',
      fallbackGifUrls: []
    })
  }
}
