import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const killallCommand: BotCommand = {
  name: 'killall',
  aliases: ['matartodos', 'arrasar_gif', 'limpiar_chat_gif'],
  category: 'GIFs · Golpes y bromas',
  description: 'Ejecuta un killall dramático en broma.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'killall',
      soloText: '🌀 @{actor} declara modo dramático total en el chat (en broma).',
      targetText: '🌀 @{actor} lanza un killall dramático (en broma) contra @{target}.',
      fallbackGifUrls: []
    })
  }
}
