import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const scaredCommand: BotCommand = {
  name: 'scared',
  aliases: ['asustado', 'miedo', 'susto'],
  category: 'GIFs · Tristeza, enojo y miedo',
  description: 'Muestra que estás asustado.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'scared',
      soloText: '😨 @{actor} se asusta de golpe.',
      targetText: '😨 @{actor} se asusta por culpa de @{target}.',
      fallbackGifUrls: []
    })
  }
}
