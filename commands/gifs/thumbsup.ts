import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const thumbsupCommand: BotCommand = {
  name: 'thumbsup',
  aliases: ['aprobar', 'pulgar_arriba', 'like_gif'],
  category: 'GIFs · Alegría y saludos',
  description: 'Aprueba con el pulgar arriba.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'thumbsup',
      soloText: '👍 @{actor} da el pulgar arriba.',
      targetText: '👍 @{actor} aprueba lo que dijo @{target}.',
      fallbackGifUrls: []
    })
  }
}
