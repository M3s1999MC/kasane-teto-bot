import type { BotCommand } from '../../src/types/teto.js'
import {
  extractFirstUrl,
  getDownloadUserTag,
  isValidHttpUrl,
  sendDownloadReply
} from '../../src/utils/tetoDownloads.js'

const MAX_BYTES = 15 * 1024 * 1024

export const cromoUrlCommand: BotCommand = {
  name: 'cromo_url',
  aliases: ['lamina_dl', 'ficha_url'],
  category: 'Descargas',
  description: 'Descarga una imagen directa (PNG/JPG/WEBP) por URL.',

  async execute(ctx) {
    const userTag = getDownloadUserTag(ctx.senderId)
    const url = extractFirstUrl(ctx.rawArgs)

    if (!url || !isValidHttpUrl(url)) {
      await sendDownloadReply(ctx, `🥖 Pasa una URL directa de imagen, @${userTag}.`)
      return
    }

    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(12_000) })
      if (!res.ok) {
        await sendDownloadReply(ctx, `¡Hmph! No respondieron bien desde esa URL, @${userTag}.`)
        return
      }

      const contentType = (res.headers.get('content-type') || '').toLowerCase()
      if (!contentType.startsWith('image/')) {
        await sendDownloadReply(ctx, `🥖 Eso no parece una imagen directa, @${userTag}.`)
        return
      }

      const buf = Buffer.from(await res.arrayBuffer())
      if (!buf.byteLength || buf.byteLength > MAX_BYTES) {
        await sendDownloadReply(
          ctx,
          `🥖 Imagen vacía o demasiado pesada para WhatsApp, @${userTag}.`
        )
        return
      }

      const mentions = ctx.senderId ? [ctx.senderId] : []
      await ctx.sock.sendMessage(
        ctx.chatId,
        { image: buf, caption: `🖼️ *CROMO* · @${userTag}`, mentions } as never,
        ctx.msg ? { quoted: ctx.msg as never } : undefined
      )
    } catch {
      await sendDownloadReply(ctx, `¡Hmph! Se agotó o falló la descarga de la imagen, @${userTag}.`)
    }
  }
}
