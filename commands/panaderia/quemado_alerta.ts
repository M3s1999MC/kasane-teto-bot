import type { BotCommand } from '../../src/types/teto.js'
import { getUserTag, sendTetoReply } from '../../src/utils/tetoPanUtils.js'

export const quemadoAlertaCommand: BotCommand = {
  name: 'quemado_alerta',
  aliases: ['humo_tostador', 'carbon_acc', 'pan_quemado'],
  category: 'Panadería, trigo y baguettes',
  description: 'Alerta cuando una tanda se pasa de tueste o saca humo.',

  async execute(ctx) {
    const userTag = getUserTag(ctx.senderId)

    await sendTetoReply(
      ctx,
      `🥖 *¡ALERTA DE TUESTE!* Se pasó un poco el horno, @${userTag}... ¡Abre la ventilación antes de que Teto te regañe!`
    )
  }
}
