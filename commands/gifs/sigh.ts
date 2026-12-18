import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const sighCommand: BotCommand = {
  name: 'sigh',
  aliases: ['suspirar', 'suspiro', 'resoplido'],
  category: 'GIFs · Tristeza, enojo y miedo',
  description: 'Suspira con calma o cansancio.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'sigh',
      soloText: '😮‍💨 @{actor} exhala un suspiro largo.',
      targetText: '😮‍💨 @{actor} suspira mirando a @{target}.',
      fallbackGifUrls: []
    })
  }
}
