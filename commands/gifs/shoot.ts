import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const shootCommand: BotCommand = {
  name: 'shoot',
  aliases: ['disparar', 'disparo_dedo', 'bang'],
  category: 'GIFs · Golpes y bromas',
  description: 'Dispara con el dedo a alguien en broma.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'shoot',
      soloText: '👉 @{actor} hace *¡bang!* con el dedo.',
      targetText: '👉 @{actor} le dispara con el dedo (en broma) a @{target}.',
      fallbackGifUrls: []
    })
  }
}
