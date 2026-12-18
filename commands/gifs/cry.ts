import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const cryCommand: BotCommand = {
  name: 'cry',
  aliases: ['llorar', 'llanto', 'lagrimas'],
  category: 'GIFs · Tristeza, enojo y miedo',
  description: 'Llora de forma dramática o sincera.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'cry',
      soloText: '😭 @{actor} se pone a llorar junto a una baguette.',
      targetText: '😭 @{actor} llora por culpa de @{target}.',
      fallbackGifUrls: []
    })
  }
}
