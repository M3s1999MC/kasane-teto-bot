import { getChatPrefix } from '../core/prefix.js'
import type { CommandContext } from '../types/teto.js'

export interface GifActionConfig {
  actionKey: string
  searchQuery?: string
  soloText: string
  targetText: string
  fallbackGifUrls?: readonly string[]
}

interface GifSourceProvider {
  name: string
  fetchGifUrl: (actionKey: string, query: string) => Promise<string | null>
}

const NEKOS_BEST_ACTIONS = new Set([
  'baka',
  'bite',
  'blush',
  'bored',
  'cry',
  'cuddle',
  'dance',
  'facepalm',
  'feed',
  'handhold',
  'happy',
  'highfive',
  'hug',
  'kiss',
  'laugh',
  'lick',
  'nod',
  'nom',
  'pat',
  'poke',
  'pout',
  'punch',
  'run',
  'sad',
  'scared',
  'scream',
  'shoot',
  'shrug',
  'sigh',
  'slap',
  'sleep',
  'smile',
  'smug',
  'stare',
  'surprised',
  'tea',
  'think',
  'thumbsup',
  'tickle',
  'wave',
  'wink',
  'yawn'
])

const WAIFU_PICS_SFW_ACTIONS = new Set([
  'blush',
  'bonk',
  'bite',
  'bully',
  'cringe',
  'cry',
  'cuddle',
  'dance',
  'glomp',
  'handhold',
  'happy',
  'highfive',
  'hug',
  'kill',
  'kiss',
  'lick',
  'nom',
  'pat',
  'poke',
  'slap',
  'smile',
  'smug',
  'wave',
  'wink',
  'yeet'
])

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

function formatDisplayTag(jid: string | undefined, fallbackName?: string): string {
  const cleanPush = (fallbackName || '').trim()
  if (cleanPush) return cleanPush.slice(0, 24)
  const rawPart = (jid || '').split('@')[0]?.split(':')[0] || ''
  const digits = rawPart.replace(/\D/g, '')
  return digits || rawPart || 'alguien'
}

function pickRandom<T>(items: readonly T[]): T | undefined {
  if (!items.length) return undefined
  return items[Math.floor(Math.random() * items.length)]
}

const nekosBestProvider: GifSourceProvider = {
  name: 'nekos_best',
  async fetchGifUrl(actionKey: string): Promise<string | null> {
    const key = actionKey.toLowerCase().trim()
    if (!NEKOS_BEST_ACTIONS.has(key)) return null

    const res = await fetch(`https://nekos.best/api/v2/${encodeURIComponent(key)}`, {
      signal: AbortSignal.timeout(6_000)
    })
    if (!res.ok) return null

    const json = (await res.json()) as {
      results?: Array<{ url?: string }>
    }
    return json.results?.[0]?.url || null
  }
}

const waifuPicsProvider: GifSourceProvider = {
  name: 'waifu_pics',
  async fetchGifUrl(actionKey: string): Promise<string | null> {
    const key = actionKey.toLowerCase().trim()
    if (!WAIFU_PICS_SFW_ACTIONS.has(key)) return null

    const res = await fetch(`https://api.waifu.pics/sfw/${encodeURIComponent(key)}`, {
      signal: AbortSignal.timeout(6_000)
    })
    if (!res.ok) return null

    const json = (await res.json()) as { url?: string }
    return json.url || null
  }
}

const giphyProvider: GifSourceProvider = {
  name: 'giphy',
  async fetchGifUrl(_actionKey: string, query: string): Promise<string | null> {
    const apiKey = (process.env.GIPHY_API_KEY || '').trim()
    if (!apiKey) return null

    const url = new URL('https://api.giphy.com/v1/gifs/search')
    url.searchParams.set('api_key', apiKey)
    url.searchParams.set('q', query)
    url.searchParams.set('limit', '15')
    url.searchParams.set('rating', 'pg-13')

    const res = await fetch(url.toString(), { signal: AbortSignal.timeout(6_000) })
    if (!res.ok) return null

    const json = (await res.json()) as {
      data?: Array<{
        images?: {
          looping?: { mp4?: string }
          downsized_medium?: { url?: string }
          original?: { mp4?: string; url?: string }
        }
      }>
    }

    const urls = (json.data || [])
      .map(
        item =>
          item.images?.looping?.mp4 ||
          item.images?.original?.mp4 ||
          item.images?.downsized_medium?.url ||
          item.images?.original?.url
      )
      .filter((u): u is string => Boolean(u))

    return pickRandom(urls) ?? null
  }
}

const tenorProvider: GifSourceProvider = {
  name: 'tenor',
  async fetchGifUrl(_actionKey: string, query: string): Promise<string | null> {
    const apiKey = (process.env.TENOR_API_KEY || '').trim()
    if (!apiKey) return null

    const url = new URL('https://tenor.googleapis.com/v2/search')
    url.searchParams.set('key', apiKey)
    url.searchParams.set('q', query)
    url.searchParams.set('limit', '15')
    url.searchParams.set('media_filter', 'mp4,gif')

    const res = await fetch(url.toString(), { signal: AbortSignal.timeout(6_000) })
    if (!res.ok) return null

    const json = (await res.json()) as {
      results?: Array<{
        media_formats?: {
          loopedmp4?: { url?: string }
          mp4?: { url?: string }
          gif?: { url?: string }
        }
      }>
    }

    const urls = (json.results || [])
      .map(
        item =>
          item.media_formats?.loopedmp4?.url ||
          item.media_formats?.mp4?.url ||
          item.media_formats?.gif?.url
      )
      .filter((u): u is string => Boolean(u))

    return pickRandom(urls) ?? null
  }
}

const envPoolProvider: GifSourceProvider = {
  name: 'env_pool',
  async fetchGifUrl(actionKey: string, query: string): Promise<string | null> {
    const raw = (process.env.GIF_SOURCES_JSON || '').trim()
    if (!raw) return null

    try {
      const parsed = JSON.parse(raw) as Record<string, string[]>
      const list =
        parsed[actionKey.toLowerCase()] || parsed[query.toLowerCase()]
      if (!Array.isArray(list) || !list.length) return null
      return pickRandom(list) ?? null
    } catch {
      return null
    }
  }
}

const PROVIDERS: readonly GifSourceProvider[] = [
  nekosBestProvider,
  waifuPicsProvider,
  giphyProvider,
  tenorProvider,
  envPoolProvider
]

async function resolveGifFromSources(actionKey: string, searchQuery?: string): Promise<string | null> {
  const query = (searchQuery || `anime ${actionKey}`).trim()

  for (const provider of PROVIDERS) {
    try {
      const url = await provider.fetchGifUrl(actionKey, query)
      if (url) return url
    } catch (err) {
      console.warn(`[gifSources:${provider.name}] Falló en "${actionKey}":`, (err as Error)?.message || err)
    }
  }

  return null
}

async function sendGifOrVideoUrl(
  ctx: CommandContext,
  mediaUrl: string,
  caption: string,
  mentions: string[]
): Promise<boolean> {
  const { sock, chatId, msg } = ctx
  const res = await fetch(mediaUrl, { signal: AbortSignal.timeout(10_000) })
  if (!res.ok) return false

  const contentType = (res.headers.get('content-type') || '').toLowerCase()
  const arrayBuf = await res.arrayBuffer()
  const buffer = Buffer.from(arrayBuf)
  if (!buffer.byteLength) return false

  if (contentType.includes('image/gif') || mediaUrl.toLowerCase().endsWith('.gif')) {
    await sock.sendMessage(
      chatId,
      {
        image: buffer,
        caption,
        mentions
      } as never,
      msg ? { quoted: msg as never } : undefined
    )
    return true
  }

  await sock.sendMessage(
    chatId,
    {
      video: buffer,
      gifPlayback: true,
      caption,
      mentions
    } as never,
    msg ? { quoted: msg as never } : undefined
  )
  return true
}

export async function runGifAction(
  ctx: CommandContext,
  config: GifActionConfig
): Promise<void> {
  const { sock, chatId, senderId, msg, chatRecord } = ctx
  const prefix = getChatPrefix(chatRecord)
  const pushName = (msg as { pushName?: string } | undefined)?.pushName
  const actorTag = formatDisplayTag(senderId, pushName)
  const targetJid = extractMentionOrQuotedJid(ctx)
  const targetTag = targetJid ? formatDisplayTag(targetJid) : ''

  const mentions = Array.from(new Set([senderId, targetJid].filter(Boolean)))
  const caption = targetTag
    ? config.targetText
        .replaceAll('{actor}', actorTag)
        .replaceAll('{target}', targetTag)
        .replaceAll('{prefix}', prefix)
    : config.soloText
        .replaceAll('{actor}', actorTag)
        .replaceAll('{prefix}', prefix)

  const mediaUrl =
    (await resolveGifFromSources(config.actionKey, config.searchQuery)) ||
    pickRandom(config.fallbackGifUrls ?? [])

  if (mediaUrl) {
    try {
      const sent = await sendGifOrVideoUrl(ctx, mediaUrl, caption, mentions)
      if (sent) return
    } catch (err) {
      console.warn(
        `[gifAction:${config.actionKey}] No se pudo enviar el medio (${mediaUrl}):`,
        (err as Error)?.message || err
      )
    }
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
