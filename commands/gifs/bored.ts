import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const boredCommand: BotCommand = {
  name: 'bored',
  aliases: ['aburrido', 'aburrimiento', 'tedio'],
  category: 'GIFs · Del día a día',
  description: 'Muestra que estás aburrido.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'bored',
      soloText: '😐 @{actor} está aburrido mirando el techo.',
      targetText: '😐 @{actor} se aburre con @{target}.',
      fallbackGifUrls: []
    })
  }
}
