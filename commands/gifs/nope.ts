import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const nopeCommand: BotCommand = {
  name: 'nope',
  aliases: ['negar', 'no_gif', 'rechazar'],
  category: 'GIFs · Del día a día',
  description: 'Di que no.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'nope',
      soloText: '🙅 @{actor} dice que no rotundo.',
      targetText: '🙅 @{actor} le dice que no a @{target}.',
      fallbackGifUrls: []
    })
  }
}
