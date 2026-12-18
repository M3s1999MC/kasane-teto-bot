import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const yawnCommand: BotCommand = {
  name: 'yawn',
  aliases: ['bostezar', 'bostezo', 'sueno'],
  category: 'GIFs · Del día a día',
  description: 'Bosteza en el chat cuando entra el sueño.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'yawn',
      soloText: '🌀 @{actor} bosteza largo... ya hace falta otro café o un buen pan.',
      targetText: '🌀 @{actor} bosteza mirando a @{target}.',
      fallbackGifUrls: []
    })
  }
}
