import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const thinkCommand: BotCommand = {
  name: 'think',
  aliases: ['pensar', 'reflexionar', 'meditar'],
  category: 'GIFs · Del día a día',
  description: 'Ponte a pensar.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'think',
      soloText: '🤔 @{actor} se queda pensando seriamente.',
      targetText: '🤔 @{actor} analiza lo que dijo @{target}.',
      fallbackGifUrls: []
    })
  }
}
