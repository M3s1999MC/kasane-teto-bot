import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const loveCommand: BotCommand = {
  name: 'love',
  aliases: ['amor', 'enamorado', 'corazon'],
  category: 'GIFs · Cariño y afecto',
  description: 'Muestra cariño o afecto.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'love',
      soloText: '🥖 @{actor} anda repartiendo amor y migas por el chat.',
      targetText: '🥖 @{actor} muestra su cariño hacia @{target}.',
      fallbackGifUrls: []
    })
  }
}
