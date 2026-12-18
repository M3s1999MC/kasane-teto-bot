import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const facepalmCommand: BotCommand = {
  name: 'facepalm',
  aliases: ['decepcion', 'cara_mano', 'palmada_cara'],
  category: 'GIFs · Tristeza, enojo y miedo',
  description: 'Llévate la mano a la cara por decepción.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'facepalm',
      soloText: '🤦 @{actor} se lleva la mano a la cara. ¡Qué desastre!',
      targetText: '🤦 @{actor} se decepciona de @{target}.',
      fallbackGifUrls: []
    })
  }
}
