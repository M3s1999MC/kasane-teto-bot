import type { BotCommand } from '../../src/types/teto.js'
import {
  extractFirstUrl,
  getDownloadUserTag,
  sendDownloadReply
} from '../../src/utils/tetoDownloads.js'
import { bobinaTetoCommand } from './bobina_teto.js'

export const piruetaTtCommand: BotCommand = {
  name: 'pirueta_tt',
  aliases: ['rulo_clip', 'pasarela_dl'],
  category: 'Descargas',
  description: 'Descarga un clip de TikTok cuando la fuente lo permite.',

  async execute(ctx) {
    const userTag = getDownloadUserTag(ctx.senderId)
    const url = extractFirstUrl(ctx.rawArgs)
    if (!url || !/tiktok\.com|vm\.tiktok\.com/i.test(url)) {
      await sendDownloadReply(ctx, `🥖 Pasa un enlace de TikTok válido, @${userTag}.`)
      return
    }
    await bobinaTetoCommand.execute(ctx)
  }
}
