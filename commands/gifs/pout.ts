import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const poutCommand: BotCommand = {
  name: 'pout',
  aliases: ['pucheros', 'puchero', 'mohin'],
  category: 'GIFs · Tristeza, enojo y miedo',
  description: 'Haz pucheros con estilo tsundere.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'pout',
      soloText: '🥖 @{actor} hace pucheros porque nadie le compartió pan.',
      targetText: '🥖 @{actor} le hace pucheros a @{target}. ¡Hmph!',
      fallbackGifUrls: []
    })
  }
}
