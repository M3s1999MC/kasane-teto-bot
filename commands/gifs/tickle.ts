import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const tickleCommand: BotCommand = {
  name: 'tickle',
  aliases: ['cosquillas', 'cosquilla', 'cosquillear'],
  category: 'GIFs · Golpes y bromas',
  description: 'Hazle cosquillas a alguien.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'tickle',
      soloText: '🌀 @{actor} se mueve de cosquillas.',
      targetText: '🌀 @{actor} le hace cosquillas a @{target}.',
      fallbackGifUrls: []
    })
  }
}
