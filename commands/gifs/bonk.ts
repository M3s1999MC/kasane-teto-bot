import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const bonkCommand: BotCommand = {
  name: 'bonk',
  aliases: ['golpe', 'coscorron', 'bonk_pan'],
  category: 'GIFs · Golpes y bromas',
  description: 'Dale un bonk amistoso a alguien.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'bonk',
      soloText: '🥖 @{actor} se da un bonk leve por distraído.',
      targetText: '🥖 *¡BONK!* @{actor} le da un toque con la baguette a @{target}.',
      fallbackGifUrls: []
    })
  }
}
