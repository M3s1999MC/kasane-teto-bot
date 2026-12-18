import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const pokeCommand: BotCommand = {
  name: 'poke',
  aliases: ['picar', 'toque_dedo', 'pica'],
  category: 'GIFs · Golpes y bromas',
  description: 'Pica a alguien con el dedo.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'poke',
      soloText: '👉 @{actor} se pica la mejilla pensando.',
      targetText: '👉 @{actor} pica con el dedo a @{target}. ¡Ey!',
      fallbackGifUrls: []
    })
  }
}
