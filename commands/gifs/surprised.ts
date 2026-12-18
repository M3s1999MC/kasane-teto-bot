import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const surprisedCommand: BotCommand = {
  name: 'surprised',
  aliases: ['sorprendido', 'sorpresa', 'asombro'],
  category: 'GIFs · Timidez y miradas',
  description: 'Muestra sorpresa.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'surprised',
      soloText: '😮 @{actor} se queda sorprendido.',
      targetText: '😮 @{actor} se sorprende por lo que hizo @{target}.',
      fallbackGifUrls: []
    })
  }
}
