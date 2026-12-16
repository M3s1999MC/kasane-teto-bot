import type { BotCommand } from '../../src/types/teto.js'
import { getUserTag, pickRandom, sendTetoReply } from '../../src/utils/tetoPanUtils.js'

const ACCIONES_PALA = [
  'Deslizaste la barra sobre la piedra caliente sin que se pegue',
  'Sacaste una tanda dorada directo hacia la mesa',
  'Acomodaste las piezas con pulso firme en el horno'
] as const

export const palaPanaderaCommand: BotCommand = {
  name: 'pala_panadera',
  aliases: ['tabla_horno', 'remo_masa', 'pala_horno'],
  category: 'Panadería, trigo y baguettes',
  description: 'Mete o saca panes del horno usando la pala panadera.',

  async execute(ctx) {
    const userTag = getUserTag(ctx.senderId)
    const accion = pickRandom(ACCIONES_PALA)

    await sendTetoReply(
      ctx,
      `🥖 *PALA PANADERA:* ${accion}, @${userTag}. 🌀`
    )
  }
}
