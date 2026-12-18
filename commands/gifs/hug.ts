import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const hugCommand: BotCommand = {
  name: 'hug',
  aliases: ['abrazar', 'abrazo', 'abraza'],
  category: 'GIFs · Cariño y afecto',
  description: 'Abraza a alguien o manda un abrazo.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'hug',
      soloText: '🥖 ¡Hmph! @{actor} se da un abrazo rápido y se acomoda los rulos.',
      targetText: '🥖 @{actor} abraza con fuerza a @{target}. ¡No te quejes tanto!',
      fallbackGifUrls: []
    })
  }
}
