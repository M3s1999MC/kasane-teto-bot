import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const cuddleCommand: BotCommand = {
  name: 'cuddle',
  aliases: ['acurrucar', 'acurrucarse', 'mimos'],
  category: 'GIFs · Cariño y afecto',
  description: 'Acurrúcate junto a alguien.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'cuddle',
      soloText: '🌀 @{actor} se acurruca entre mantas y baguettes.',
      targetText: '🌀 @{actor} se acurruca junto a @{target}.',
      fallbackGifUrls: []
    })
  }
}
