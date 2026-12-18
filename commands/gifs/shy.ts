import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const shyCommand: BotCommand = {
  name: 'shy',
  aliases: ['timido', 'tímido', 'pena'],
  category: 'GIFs · Timidez y miradas',
  description: 'Muestra timidez.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'shy',
      soloText: '🙈 @{actor} se pone tímido de repente.',
      targetText: '🙈 @{actor} se muestra tímido ante @{target}.',
      fallbackGifUrls: []
    })
  }
}
