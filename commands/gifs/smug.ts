import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const smugCommand: BotCommand = {
  name: 'smug',
  aliases: ['engreido', 'engreído', 'superioridad'],
  category: 'GIFs · Timidez y miradas',
  description: 'Pon cara engreída o de superioridad.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'smug',
      soloText: '😏 @{actor} sonríe con aire de superioridad. ¡Hmph!',
      targetText: '😏 @{actor} mira con aire engreído a @{target}.',
      fallbackGifUrls: []
    })
  }
}
