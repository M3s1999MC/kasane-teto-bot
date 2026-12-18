import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const eatCommand: BotCommand = {
  name: 'eat',
  aliases: ['comida', 'comer_algo', 'alimento'],
  category: 'GIFs · Del día a día',
  description: 'Come algo delicioso.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'eat',
      soloText: '🥖 @{actor} se come una baguette entera sin pestañear.',
      targetText: '🥖 @{actor} come algo rico con @{target}.',
      fallbackGifUrls: []
    })
  }
}
