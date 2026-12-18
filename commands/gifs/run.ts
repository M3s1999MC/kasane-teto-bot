import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const runCommand: BotCommand = {
  name: 'run',
  aliases: ['correr', 'huir', 'escapar'],
  category: 'GIFs · Del día a día',
  description: 'Sal corriendo.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'run',
      soloText: '🏃 @{actor} sale corriendo a toda velocidad.',
      targetText: '🏃 @{actor} sale corriendo lejos de @{target}.',
      fallbackGifUrls: []
    })
  }
}
