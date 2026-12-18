import type { BotCommand } from '../../src/types/teto.js'
import { GACHA_POOL, getGachaUserTag, sendGachaMessage } from '../../src/utils/tetoGacha.js'

export const vitrinaGachaCommand: BotCommand = {
  name: 'vitrina_gacha',
  aliases: ['probabilidades_gacha', 'rates_gacha', 'banner_teto'],
  category: 'Gacha',
  description: 'Muestra las probabilidades, orígenes y premios del gacha.',

  async execute(ctx) {
    const userTag = getGachaUserTag(ctx.senderId)
    const countByOrigin = (origin: string) =>
      GACHA_POOL.filter(item => item.origen === origin).length

    await sendGachaMessage(
      ctx,
      [
        '🥖 *BANNER GACHA · PANADERÍA, VOCALOID & UTAU*',
        '• *Legendario* (`4%`) · *Épico* (`14%`) · *Raro* (`30%`) · *Común* (`52%`)',
        `• *Pool total:* \`${GACHA_POOL.length}\` piezas (\`Panadería: ${countByOrigin('Panadería')}\`, \`UTAU: ${countByOrigin('UTAU')}\`, \`VOCALOID: ${countByOrigin('VOCALOID')}\`, \`Híbrido: ${countByOrigin('Híbrido')}\`)`,
        `🌀 ¡A probar suerte, @${userTag}!`
      ].join('\n')
    )
  }
}
