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

function resolveAudioMimetype(filePath: string): string {
  const lower = filePath.toLowerCase()
  if (lower.endsWith('.m4a')) return 'audio/mp4'
  if (lower.endsWith('.ogg')) return 'audio/ogg; codecs=opus'
  return 'audio/mpeg'
}

export const hornoAudioCommand: BotCommand = {
  name: 'horno_audio',
  aliases: ['pista_teto', 'eco_mp3'],
  category: 'Descargas',
  description: 'Descarga el audio de un enlace compatible mediante la API configurada.',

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

    const result = await runApiDownload(url, 'audio')
    if (!result) {
      await sendDownloadReply(
        ctx,
        `¡Hmph! No pude bajar el audio de ese enlace, @${userTag}. Revisa \`DOWNLOAD_API_URL\` en Render.`
      )
      return
    }

    try {
      const audioBuffer = await fs.promises.readFile(result.filePath)
      await ctx.sock.sendMessage(
        ctx.chatId,
        {
          audio: audioBuffer,
          mimetype: resolveAudioMimetype(result.filePath),
          ptt: false
        } as never,
        ctx.msg ? { quoted: ctx.msg as never } : undefined
      )
    } finally {
      await cleanupTempFile(result.filePath)
    }
  }
}
