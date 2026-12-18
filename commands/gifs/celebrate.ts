import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const celebrateCommand: BotCommand = {
  name: 'celebrate',
  aliases: ['celebrar', 'festejar', 'fiesta_gif'],
  category: 'GIFs · Alegría y saludos',
  description: 'Celebra con todos en el chat.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'celebrate',
      soloText: '🎉 @{actor} celebra en grande. ¡Hoy sí hay motivo!',
      targetText: '🎉 @{actor} celebra junto a @{target}.',
      fallbackGifUrls: []
    })
  }
}
