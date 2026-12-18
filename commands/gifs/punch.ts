import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const punchCommand: BotCommand = {
  name: 'punch',
  aliases: ['puñetazo', 'punetazo', 'golpe_fuerte'],
  category: 'GIFs · Golpes y bromas',
  description: 'Dale un puñetazo amistoso en broma a alguien.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'punch',
      soloText: '👊 @{actor} lanza un puñetazo al aire.',
      targetText: '👊 @{actor} le da un puñetazo en broma a @{target}.',
      fallbackGifUrls: []
    })
  }
}
