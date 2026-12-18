import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const killCommand: BotCommand = {
  name: 'kill',
  aliases: ['matar', 'asesinar', 'eliminar_gif'],
  category: 'GIFs · Golpes y bromas',
  description: 'Elimina a alguien de forma dramática (en broma).',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'kill',
      soloText: '🎭 @{actor} cae derrotado en escena de forma dramática.',
      targetText: '🎭 @{actor} elimina dramáticamente (en broma) a @{target}.',
      fallbackGifUrls: []
    })
  }
}
