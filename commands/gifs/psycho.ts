import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const psychoCommand: BotCommand = {
  name: 'psycho',
  aliases: ['psicopata', 'psicópata', 'locura_gif'],
  category: 'GIFs · Golpes y bromas',
  description: 'Hazte el psicópata en broma.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'psycho',
      soloText: '🌀 @{actor} pone cara de broma exagerada.',
      targetText: '🌀 @{actor} actúa como psicópata de comedia frente a @{target}.',
      fallbackGifUrls: []
    })
  }
}
