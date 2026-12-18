import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const sadCommand: BotCommand = {
  name: 'sad',
  aliases: ['triste', 'bajon', 'tristeza'],
  category: 'GIFs · Tristeza, enojo y miedo',
  description: 'Muestra tristeza.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'sad',
      soloText: '😔 @{actor} anda cabizbajo hoy.',
      targetText: '😔 @{actor} se pone triste con @{target}.',
      fallbackGifUrls: []
    })
  }
}
