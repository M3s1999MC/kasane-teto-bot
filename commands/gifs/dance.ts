import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const danceCommand: BotCommand = {
  name: 'dance',
  aliases: ['bailar', 'baile', 'ritmo_gif'],
  category: 'GIFs · Alegría y saludos',
  description: 'Ponte a bailar en el chat.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'dance',
      soloText: '💃 @{actor} se pone a bailar sin pedir permiso.',
      targetText: '💃 @{actor} saca a bailar a @{target}.',
      fallbackGifUrls: []
    })
  }
}
