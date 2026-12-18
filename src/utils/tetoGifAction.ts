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
  fetchGifUrl: (query: string) => Promise<string | null>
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

function pickRandom<T>(items: readonly T[]): T | undefined {
  if (!items.length) return undefined
  return items[Math.floor(Math.random() * items.length)]
}

// Fuente 1: Giphy (requiere GIPHY_API_KEY en el entorno)
const giphyProvider: GifSourceProvider = {
  name: 'giphy',
  async fetchGifUrl(query: string): Promise<string | null> {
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

// Fuente 2: Tenor (requiere TENOR_API_KEY en el entorno)
const tenorProvider: GifSourceProvider = {
  name: 'tenor',
  async fetchGifUrl(query: string): Promise<string | null> {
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

// Fuente 3: Pool de URLs por entorno (GIF_SOURCES_JSON='{"hug":["https://..."]}')
const envPoolProvider: GifSourceProvider = {
  name: 'env_pool',
  async fetchGifUrl(query: string): Promise<string | null> {
    const raw = (process.env.GIF_SOURCES_JSON || '').trim()
    if (!raw) return null

    try {
      const parsed = JSON.parse(raw) as Record<string, string[]>
      const list = parsed[query.toLowerCase()]
      if (!Array.isArray(list) || !list.length) return null
      return pickRandom(list) ?? null
    } catch {
      return null
    }
  }
}

const PROVIDERS: readonly GifSourceProvider[] = [
  giphyProvider,
  tenorProvider,
  envPoolProvider
]

async function resolveGifFromSources(actionKey: string, searchQuery?: string): Promise<string | null> {
  const query = (searchQuery || `anime ${actionKey}`).trim()

  for (const provider of PROVIDERS) {
    try {
      const url = await provider.fetchGifUrl(query)
      if (url) return url
    } catch (err) {
      console.warn(`[gifSources:${provider.name}] Falló en "${query}":`, (err as Error)?.message || err)
    }
  }

  return null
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
    (await resolveGifFromSources(config.actionKey, config.searchQuery)) ||
    pickRandom(config.fallbackGifUrls ?? [])

  if (gifUrl) {
    try {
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
    } catch (err) {
      console.warn(
        `[gifAction:${config.actionKey}] No se pudo enviar el medio (${gifUrl}):`,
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
