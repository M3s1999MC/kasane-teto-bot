import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import type { CommandContext } from '../types/teto.js'

const TMP_DIR = path.join(os.tmpdir(), 'teto-downloads')

export interface DownloadResult {
  filePath: string
  title: string
  source: 'api'
}

export function getDownloadUserTag(senderId?: string): string {
  return (senderId || '').split('@')[0] || 'usuario'
}

export function extractFirstUrl(raw?: string): string | null {
  const text = (raw || '').trim()
  if (!text) return null
  const match = text.match(/https?:\/\/[^\s<>()]+/i)
  return match ? match[0] : null
}

export function parseHttpUrl(value?: string | null): URL | null {
  const clean = (value || '').trim()
  if (!clean) return null
  const withScheme = /^https?:\/\//i.test(clean) ? clean : `https://${clean}`
  try {
    const parsed = new URL(withScheme)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null
    if (!parsed.hostname) return null
    return parsed
  } catch {
    return null
  }
}

export function isValidHttpUrl(value: string): boolean {
  return parseHttpUrl(value) !== null
}

export function normalizeMediaUrl(rawUrl: string): string {
  const parsed = parseHttpUrl(rawUrl)
  if (!parsed) return rawUrl.trim()

  const host = parsed.hostname.toLowerCase()
  if (host.includes('youtube.com') && parsed.pathname === '/watch') {
    const videoId = parsed.searchParams.get('v')
    if (videoId) return `https://www.youtube.com/watch?v=${videoId}`
  }

  if (host === 'youtu.be') {
    const id = parsed.pathname.replace(/^\/+/, '').split('/')[0]
    if (id) return `https://www.youtube.com/watch?v=${id}`
  }

  return parsed.toString()
}

function sanitizeExt(mimeOrUrl: string, mode: 'video' | 'audio'): string {
  const lower = mimeOrUrl.toLowerCase()
  if (mode === 'audio') {
    if (lower.includes('ogg')) return 'ogg'
    if (lower.includes('m4a') || lower.includes('mp4')) return 'm4a'
    return 'mp3'
  }
  if (lower.includes('webm')) return 'webm'
  return 'mp4'
}

export async function runApiDownload(
  rawUrl: string,
  mode: 'video' | 'audio'
): Promise<DownloadResult | null> {
  const apiBase = parseHttpUrl(process.env.DOWNLOAD_API_URL)
  if (!apiBase) return null

  const cleanUrl = normalizeMediaUrl(rawUrl)
  const apiKey = (process.env.DOWNLOAD_API_KEY || '').trim()

  const endpoint = new URL(apiBase.toString())
  endpoint.searchParams.set('url', cleanUrl)
  endpoint.searchParams.set('mode', mode)

  const headers: Record<string, string> = {
    Accept: 'application/json'
  }
  if (apiKey) {
    headers.Authorization = `Bearer ${apiKey}`
    headers['x-api-key'] = apiKey
  }

  try {
    const res = await fetch(endpoint.toString(), {
      headers,
      signal: AbortSignal.timeout(20_000)
    })
    if (!res.ok) return null

    const data = (await res.json()) as {
      url?: string
      downloadUrl?: string
      title?: string
    }
    const mediaUrl = parseHttpUrl(data.downloadUrl || data.url)
    if (!mediaUrl) return null

    const mediaRes = await fetch(mediaUrl.toString(), {
      signal: AbortSignal.timeout(60_000)
    })
    if (!mediaRes.ok) return null

    const buf = Buffer.from(await mediaRes.arrayBuffer())
    if (!buf.byteLength) return null

    await fs.promises.mkdir(TMP_DIR, { recursive: true })
    const ext = sanitizeExt(
      `${mediaRes.headers.get('content-type') || ''} ${mediaUrl.toString()}`,
      mode
    )
    const filePath = path.join(TMP_DIR, `${Date.now()}-api.${ext}`)
    await fs.promises.writeFile(filePath, buf)

    return {
      filePath,
      title: (data.title || 'descarga_api').trim(),
      source: 'api'
    }
  } catch {
    return null
  }
}

export async function cleanupTempFile(filePath: string): Promise<void> {
  await fs.promises.unlink(filePath).catch(() => {})
}

export async function sendDownloadReply(
  ctx: CommandContext,
  text: string
): Promise<void> {
  const mentions = ctx.senderId ? [ctx.senderId] : []
  await ctx.sock.sendMessage(
    ctx.chatId,
    { text, mentions },
    ctx.msg ? { quoted: ctx.msg as never } : undefined
  )
}
