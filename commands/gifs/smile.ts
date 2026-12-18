import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const smileCommand: BotCommand = {
  name: 'smile',
  aliases: ['sonreir', 'sonreír', 'sonrisa'],
  category: 'GIFs · Alegría y saludos',
  description: 'Sonríe en el chat.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'smile',
      soloText: '😊 @{actor} esboza una sonrisa tranquila.',
      targetText: '😊 @{actor} le sonríe a @{target}.',
      fallbackGifUrls: []
    })
  }
}
