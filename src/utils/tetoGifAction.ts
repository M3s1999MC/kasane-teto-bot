import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { getChatPrefix } from '../core/prefix.js'
import type { CommandContext } from '../types/teto.js'

export interface GifActionConfig {
  actionKey: string
  soloText: string
  targetText: string
  fallbackGifUrls: readonly string[]
}

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const LOCAL_GIF_DIRS = [
  path.join(__dirname, '..', '..', 'assets', 'gifs'),
  path.join(process.cwd(), 'assets', 'gifs')
]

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

function findLocalGifBuffer(actionKey: string): Buffer | null {
  const baseDir = LOCAL_GIF_DIRS.find(dir => fs.existsSync(dir))
  if (!baseDir) return null

  const candidates = [
    path.join(baseDir, `${actionKey}.mp4`),
    path.join(baseDir, `${actionKey}.gif`),
    path.join(baseDir, actionKey, '1.mp4'),
    path.join(baseDir, actionKey, '1.gif')
  ]

  for (const filePath of candidates) {
    if (fs.existsSync(filePath)) {
      return fs.readFileSync(filePath)
    }
  }

  return null
}

function pickRandomItem<T>(items: readonly T[]): T | undefined {
  if (!items.length) return undefined
  return items[Math.floor(Math.random() * items.length)]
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

  const localBuffer = findLocalGifBuffer(config.actionKey)
  const gifUrl = pickRandomItem(config.fallbackGifUrls)

  try {
    if (localBuffer) {
      await sock.sendMessage(
        chatId,
        {
          video: localBuffer,
          gifPlayback: true,
          caption,
          mentions
        } as never,
        msg ? { quoted: msg as never } : undefined
      )
      return
    }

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
  } catch (err) {
    console.warn(`[gifAction:${config.actionKey}] Falló el envío multimedia:`, (err as Error)?.message || err)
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
