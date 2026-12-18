import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const cringeCommand: BotCommand = {
  name: 'cringe',
  aliases: ['grima', 'pena_ajena', 'cosita'],
  category: 'GIFs · Tristeza, enojo y miedo',
  description: 'Muestra grima o incomodidad.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'cringe',
      soloText: '😬 @{actor} siente grima de solo pensarlo.',
      targetText: '😬 @{actor} le hace cara de grima a @{target}.',
      fallbackGifUrls: []
    })
  }
}
