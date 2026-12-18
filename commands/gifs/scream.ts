import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const screamCommand: BotCommand = {
  name: 'scream',
  aliases: ['gritar', 'grito', 'alarido'],
  category: 'GIFs · Tristeza, enojo y miedo',
  description: 'Grita en el chat.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'scream',
      soloText: '😱 @{actor} pega un grito que retumba en toda la panadería.',
      targetText: '😱 @{actor} le grita a @{target}.',
      fallbackGifUrls: []
    })
  }
}
