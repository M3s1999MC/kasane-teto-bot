import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const highfiveCommand: BotCommand = {
  name: 'highfive',
  aliases: ['chocar', 'chocar_cinco', 'cinco'],
  category: 'GIFs · Cariño y afecto',
  description: 'Choca los cinco con alguien.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'highfive',
      soloText: '✋ @{actor} choca la palma en el aire. *¡Plaf!*',
      targetText: '✋ @{actor} choca los cinco con @{target}. ¡Buen golpe!',
      fallbackGifUrls: []
    })
  }
}
