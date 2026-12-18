import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const jumpCommand: BotCommand = {
  name: 'jump',
  aliases: ['saltar', 'brincar', 'salto'],
  category: 'GIFs · Alegría y saludos',
  description: 'Salta de la emoción.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'jump',
      soloText: '🌀 @{actor} pega un salto de emoción.',
      targetText: '🌀 @{actor} salta emocionado junto a @{target}.',
      fallbackGifUrls: []
    })
  }
}
