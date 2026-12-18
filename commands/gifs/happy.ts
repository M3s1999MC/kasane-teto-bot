import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const happyCommand: BotCommand = {
  name: 'happy',
  aliases: ['feliz', 'alegre', 'contento'],
  category: 'GIFs · Alegría y saludos',
  description: 'Muestra lo feliz que estás.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'happy',
      soloText: '😄 @{actor} está de buen humor hoy.',
      targetText: '😄 @{actor} se alegra por @{target}.',
      fallbackGifUrls: []
    })
  }
}
