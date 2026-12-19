import fs from 'node:fs'
import type { BotCommand } from '../../src/types/teto.js'
import {
  cleanupTempFile,
  extractFirstUrl,
  getDownloadUserTag,
  isValidHttpUrl,
  runApiDownload,
  sendDownloadReply
} from '../../src/utils/tetoDownloads.js'

function resolveVideoMimetype(filePath: string): string {
  return filePath.toLowerCase().endsWith('.webm') ? 'video/webm' : 'video/mp4'
}

export const bobinaTetoCommand: BotCommand = {
  name: 'bobina_teto',
  aliases: ['cinta_mp4', 'rollo_dl'],
  category: 'Descargas',
  description: 'Descarga un video desde un enlace compatible mediante la API configurada.',

  async execute(ctx) {
    const userTag = getDownloadUserTag(ctx.senderId)
    const url = extractFirstUrl(ctx.rawArgs)

    if (!url || !isValidHttpUrl(url)) {
      await sendDownloadReply(
        ctx,
        `🥖 Pasa un enlace válido, @${userTag}. Ej: \`#bobina_teto https://...\``
      )
      return
    }

    await sendDownloadReply(ctx, `🌀 *BOBINA DE TETO:* Bajando clip para @${userTag}...`)

    const result = await runApiDownload(url, 'video')
    if (!result) {
      await sendDownloadReply(
        ctx,
        `¡Hmph! Falló la descarga del video, @${userTag}. Revisa \`DOWNLOAD_API_URL\` en Render.`
      )
      return
    }

    try {
      const videoBuffer = await fs.promises.readFile(result.filePath)
      const mentions = ctx.senderId ? [ctx.senderId] : []
      await ctx.sock.sendMessage(
        ctx.chatId,
        {
          video: videoBuffer,
          mimetype: resolveVideoMimetype(result.filePath),
          caption: `🎬 *${result.title}* · @${userTag}`,
          mentions
        } as never,
        ctx.msg ? { quoted: ctx.msg as never } : undefined
      )
    } finally {
      await cleanupTempFile(result.filePath)
    }
  }
}
