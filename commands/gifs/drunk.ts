import type { BotCommand } from '../../src/types/teto.js'
import { runGifAction } from '../../src/utils/tetoGifAction.js'

export const drunkCommand: BotCommand = {
  name: 'drunk',
  aliases: ['borracho', 'mareado', 'copas'],
  category: 'GIFs · Del día a día',
  description: 'Muestra que andas mareado o pasado de copas en broma.',

  async execute(ctx) {
    await runGifAction(ctx, {
      actionKey: 'drunk',
      soloText: '🥴 @{actor} camina chueco de tanto azúcar y pan.',
      targetText: '🥴 @{actor} anda mareado junto a @{target}.',
      fallbackGifUrls: []
    })
  }
}
