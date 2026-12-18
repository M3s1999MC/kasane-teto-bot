import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const clapCommand: BotCommand = {
  name: 'clap',
  aliases: ['aplaudir', 'aplausos', 'bravo_gif'],
  category: 'GIFs · Alegría y saludos',
  description: 'Aplaude algo o a alguien.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'clap',
      soloText: '👏 @{actor} aplaude con ganas.',
      targetText: '👏 @{actor} le aplaude a @{target}.',
      fallbackGifUrls: []
    })
  }
}
