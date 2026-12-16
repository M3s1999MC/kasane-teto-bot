import type { BotCommand } from '../../src/types/teto.js'
import { getUserTag, sendTetoReply } from '../../src/utils/tetoPanUtils.js'

export const migajonLluviaCommand: BotCommand = {
  name: 'migajon_lluvia',
  aliases: ['polvo_migas', 'restos_mesa', 'limpiar_migas'],
  category: 'Panadería, trigo y baguettes',
  description: 'Barre y recoge las migas que quedaron sobre la mesa.',

  async execute(ctx) {
    const userTag = getUserTag(ctx.senderId)

    await sendTetoReply(
      ctx,
      `🥖 *MESA LIMPIA:* Barrí las migas de la barra, @${userTag}. ¡Nada se desperdicia aquí!`
    )
  }
}
