import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const nodCommand: BotCommand = {
  name: 'nod',
  aliases: ['asentir', 'afirmar', 'si_cabeza'],
  category: 'GIFs · Alegría y saludos',
  description: 'Asiente con la cabeza.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'nod',
      soloText: '🌀 @{actor} asiente con la cabeza. ¡Hmph, tiene sentido!',
      targetText: '🌀 @{actor} asiente ante @{target}.',
      fallbackGifUrls: []
    })
  }
}
