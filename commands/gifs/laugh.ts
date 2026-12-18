import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const laughCommand: BotCommand = {
  name: 'laugh',
  aliases: ['reir', 'reír', 'risa'],
  category: 'GIFs · Alegría y saludos',
  description: 'Ríete de algo o de alguien.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'laugh',
      soloText: '😂 @{actor} no puede contener la risa.',
      targetText: '😂 @{actor} se ríe de @{target}.',
      fallbackGifUrls: []
    })
  }
}
