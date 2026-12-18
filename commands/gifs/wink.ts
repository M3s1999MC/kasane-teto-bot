import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const winkCommand: BotCommand = {
  name: 'wink',
  aliases: ['guiñar', 'guiño', 'guino'],
  category: 'GIFs · Alegría y saludos',
  description: 'Guiña un ojo a alguien.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'wink',
      soloText: '😉 @{actor} guiña un ojo con complicidad.',
      targetText: '😉 @{actor} le guiña un ojo a @{target}.',
      fallbackGifUrls: []
    })
  }
}
