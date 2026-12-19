import fs from 'node:fs'
import type { BotCommand } from '../../src/types/teto.js'
import {
  cleanupTempFile,
  extractFirstUrl,
  getDownloadUserTag,
  isValidHttpUrl,
  runYtdlpDownload,
  sendDownloadReply
} from '../../src/utils/tetoDownloads.js'

export const hornoAudioCommand: BotCommand = {
  name: 'horno_audio',
  aliases: ['pista_teto', 'eco_mp3'],
  category: 'Descargas',
  description: 'Descarga el audio de un enlace compatible (YouTube, TikTok, etc.).',

  async execute(ctx) {
    const userTag = getDownloadUserTag(ctx.senderId)
    const url = extractFirstUrl(ctx.rawArgs)

    if (!url || !isValidHttpUrl(url)) {
      await sendDownloadReply(
        ctx,
        `🥖 Pasa un enlace válido, @${userTag}. Ej: \`#horno_audio https://...\``
      )
      return
    }

    await sendDownloadReply(ctx, `🌀 *HORNO DE AUDIO:* Preparando pista para @${userTag}...`)

    const result = await runYtdlpDownload(url, 'audio')
    if (!result) {
      await sendDownloadReply(
        ctx,
        `¡Hmph! No pude bajar el audio de ese enlace, @${userTag}. Revisa que \`yt-dlp\` y \`ffmpeg\` estén disponibles en el entorno.`
      )
      return
    }

    try {
      const audioBuffer = await fs.promises.readFile(result.filePath)
      await ctx.sock.sendMessage(
        ctx.chatId,
        {
          audio: audioBuffer,
          mimetype: 'audio/mpeg',
          ptt: false
        } as never,
        ctx.msg ? { quoted: ctx.msg as never } : undefined
      )
    } finally {
      await cleanupTempFile(result.filePath)
    }
  }
}
