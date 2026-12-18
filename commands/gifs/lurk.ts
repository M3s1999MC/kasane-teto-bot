import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const lurkCommand: BotCommand = {
  name: 'lurk',
  aliases: ['acechar', 'espiar', 'sombras'],
  category: 'GIFs · Timidez y miradas',
  description: 'Acecha en silencio desde las sombras.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'lurk',
      soloText: '👀 @{actor} observa en silencio desde las sombras.',
      targetText: '👀 @{actor} vigila en silencio a @{target}.',
      fallbackGifUrls: []
    })
  }
}
