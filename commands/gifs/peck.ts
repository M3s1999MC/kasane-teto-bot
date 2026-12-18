import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const peckCommand: BotCommand = {
  name: 'peck',
  aliases: ['piquito', 'pico_corto', 'beso_corto'],
  category: 'GIFs · Cariño y afecto',
  description: 'Dale un piquito rápido a alguien.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'peck',
      soloText: '🌀 @{actor} da un toque rápido y disimula.',
      targetText: '🌀 @{actor} le da un piquito a @{target}.',
      fallbackGifUrls: []
    })
  }
}
