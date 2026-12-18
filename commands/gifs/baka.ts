import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const bakaCommand: BotCommand = {
  name: 'baka',
  aliases: ['tonto', 'bobo', 'zonzo'],
  category: 'GIFs · Golpes y bromas',
  description: 'Dile «baka» a alguien en broma.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'baka',
      soloText: '🥖 @{actor} se llama a sí mismo baka por despistado.',
      targetText: '🥖 ¡Baka! @{actor} le dice tonto en broma a @{target}.',
      fallbackGifUrls: []
    })
  }
}
