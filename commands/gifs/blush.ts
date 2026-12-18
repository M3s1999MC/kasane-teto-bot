import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const blushCommand: BotCommand = {
  name: 'blush',
  aliases: ['sonrojar', 'sonrojo', 'sonrojado'],
  category: 'GIFs · Timidez y miradas',
  description: 'Muestra sonrojo en el chat.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'blush',
      soloText: '🌀 @{actor} se sonroja de golpe. ¡N-no es por nada en especial!',
      targetText: '🌀 @{actor} se sonroja al mirar a @{target}.',
      fallbackGifUrls: []
    })
  }
}
