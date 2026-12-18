import type { proto } from '@whiskeysockets/baileys'
import { getChatPrefix } from '../core/prefix.js'
import type { CommandContext } from '../types/teto.js'

export interface GifActionConfig {
  actionKey: string
  soloText: string
  targetText: string
  fallbackGifUrls: readonly string[]
}

function extractMentionOrQuotedJid(ctx: CommandContext): string {
  const m = ctx.msg.message
  const contextInfo =
    m?.extendedTextMessage?.contextInfo ||
    m?.imageMessage?.contextInfo ||
    m?.videoMessage?.contextInfo ||
    m?.stickerMessage?.contextInfo

  const mentioned = contextInfo?.mentionedJid?.[0]
  if (mentioned) return mentioned

  if (contextInfo?.participant) return contextInfo.participant

  const rawArg = (ctx.rawArgs || '').trim().split(/\s+/)[0] || ''
  const digits = rawArg.replace(/\D/g, '')
  if (digits.length >= 7) return `${digits}@s.whatsapp.net`

  return ''
}

export async function runGifAction(
  ctx: CommandContext,
  config: GifActionConfig
): Promise<void> {
  const { sock, chatId, senderId, msg, chatRecord } = ctx
  const prefix = getChatPrefix(chatRecord)
  const actorTag = (senderId || '').split('@')[0] || 'alguien'
  const targetJid = extractMentionOrQuotedJid(ctx)
  const targetTag = targetJid ? targetJid.split('@')[0] : ''

  const mentions = Array.from(new Set([senderId, targetJid].filter(Boolean)))
  const caption = targetTag
    ? config.targetText
        .replaceAll('{actor}', actorTag)
        .replaceAll('{target}', targetTag)
        .replaceAll('{prefix}', prefix)
    : config.soloText
        .replaceAll('{actor}', actorTag)
        .replaceAll('{prefix}', prefix)

  const gifUrl =
    config.fallbackGifUrls[Math.floor(Math.random() * config.fallbackGifUrls.length)]

  if (gifUrl) {
    await sock.sendMessage(
      chatId,
      {
        video: { url: gifUrl },
        gifPlayback: true,
        caption,
        mentions
      } as never,
      msg ? { quoted: msg as never } : undefined
    )
    return
  }

  await sock.sendMessage(
    chatId,
    {
      text: `🌀 *${config.actionKey.toUpperCase()}* · ${caption}`,
      mentions
    },
    msg ? { quoted: msg as never } : undefined
  )
}
