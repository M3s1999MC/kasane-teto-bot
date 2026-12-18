import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const nomCommand: BotCommand = {
  name: 'nom',
  aliases: ['comer', 'nam', 'morder_rico'],
  category: 'GIFs · Del día a día',
  description: 'Haz «ñam» mordiendo algo.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'nom',
      soloText: '😋 *¡Ñam, ñam!* @{actor} disfruta un bocado.',
      targetText: '😋 *¡Ñam!* @{actor} comparte un bocado con @{target}.',
      fallbackGifUrls: []
    })
  }
}
