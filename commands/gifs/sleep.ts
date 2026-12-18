import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const sleepCommand: BotCommand = {
  name: 'sleep',
  aliases: ['dormir', 'siesta', 'zzzz'],
  category: 'GIFs · Del día a día',
  description: 'Quédate dormido.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'sleep',
      soloText: '💤 @{actor} se queda dormido... *zzz*.',
      targetText: '💤 @{actor} se duerme al lado de @{target}.',
      fallbackGifUrls: []
    })
  }
}
