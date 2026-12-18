import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const cookieCommand: BotCommand = {
  name: 'cookie',
  aliases: ['galleta', 'galletita', 'dar_galleta'],
  category: 'GIFs · Cariño y afecto',
  description: 'Comparte una galleta con alguien o contigo mismo.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'cookie',
      soloText: '🍪 @{actor} agarra una galleta recién horneada. ¡No pidas migas!',
      targetText: '🍪 @{actor} le comparte una galleta a @{target}. ¡Hmph, no se diga que no convido!',
      fallbackGifUrls: []
    })
  }
}
