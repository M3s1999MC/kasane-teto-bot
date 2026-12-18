import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const stareCommand: BotCommand = {
  name: 'stare',
  aliases: ['mirar', 'mirada_fija', 'observar'],
  category: 'GIFs · Timidez y miradas',
  description: 'Mira fijamente a alguien.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'stare',
      soloText: '👁️ @{actor} se queda mirando fijamente al vacío.',
      targetText: '👁️ @{actor} mira fijamente a @{target} sin parpadear.',
      fallbackGifUrls: []
    })
  }
}
