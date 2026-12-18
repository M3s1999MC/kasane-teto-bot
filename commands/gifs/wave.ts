import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const waveCommand: BotCommand = {
  name: 'wave',
  aliases: ['saludar', 'hola_gif', 'saluda'],
  category: 'GIFs · Alegría y saludos',
  description: 'Saluda con la mano en el chat.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'wave',
      soloText: '🌀 @{actor} saluda con la mano al chat. ¡Qué tal andan!',
      targetText: '🌀 @{actor} saluda con la mano a @{target}.',
      fallbackGifUrls: []
    })
  }
}
