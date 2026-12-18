import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const patCommand: BotCommand = {
  name: 'pat',
  aliases: ['darpalmada', 'caricia', 'acariciar'],
  category: 'GIFs · Cariño y afecto',
  description: 'Acaricia la cabeza de alguien.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'pat',
      soloText: '🌀 @{actor} se acaricia la cabeza pensando en baguettes.',
      targetText: '🌀 @{actor} acaricia la cabeza de @{target}. *Pat, pat*... ¡hmph!',
      fallbackGifUrls: []
    })
  }
}
