import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const shrugCommand: BotCommand = {
  name: 'shrug',
  aliases: ['encogerse', 'hombros', 'ni_idea'],
  category: 'GIFs · Del día a día',
  description: 'Encógete de hombros.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'shrug',
      soloText: '🤷 @{actor} se encoge de hombros.',
      targetText: '🤷 @{actor} se encoge de hombros ante @{target}.',
      fallbackGifUrls: []
    })
  }
}
