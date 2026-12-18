import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const angryCommand: BotCommand = {
  name: 'angry',
  aliases: ['enojado', 'enfadado', 'molesto'],
  category: 'GIFs · Tristeza, enojo y miedo',
  description: 'Muestra enojo o molestia.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'angry',
      soloText: '💢 @{actor} se enoja. ¡No le hagan gastar paciencia!',
      targetText: '💢 @{actor} se molesta con @{target}.',
      fallbackGifUrls: []
    })
  }
}
