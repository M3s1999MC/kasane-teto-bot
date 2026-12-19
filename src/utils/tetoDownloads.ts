import { execFile } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import type { CommandContext } from '../types/teto.js'

const execFileAsync = promisify(execFile)
const TMP_DIR = path.join(os.tmpdir(), 'teto-downloads')

export function getDownloadUserTag(senderId?: string): string {
  return (senderId || '').split('@')[0] || 'usuario'
}

export function extractFirstUrl(raw?: string): string | null {
  const text = (raw || '').trim()
  if (!text) return null
  const match = text.match(/https?:\/\/[^\s<>()]+/i)
  return match ? match[0] : null
}

export function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

export async function runYtdlpDownload(
  url: string,
  mode: 'video' | 'audio'
): Promise<{ filePath: string; title: string } | null> {
  await fs.promises.mkdir(TMP_DIR, { recursive: true })
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  const outTemplate = path.join(TMP_DIR, `${id}.%(ext)s`)

  const args =
    mode === 'audio'
      ? [
          '--no-playlist',
          '-x',
          '--audio-format',
          'mp3',
          '--audio-quality',
          '128K',
          '-o',
          outTemplate,
          url
        ]
      : [
          '--no-playlist',
          '-f',
          'bv*[height<=720][ext=mp4]+ba[ext=m4a]/b[ext=mp4]/best',
          '--merge-output-format',
          'mp4',
          '-o',
          outTemplate,
          url
        ]

  try {
    const { stdout } = await execFileAsync('yt-dlp', ['--print', 'title', ...args], {
      timeout: 120_000
    })
    const title = stdout.split(/\r?\n/).find(Boolean)?.trim() || 'archivo'
    const files = await fs.promises.readdir(TMP_DIR)
    const matched = files.find(f => f.startsWith(`${id}.`) && !f.endsWith('.part'))
    if (!matched) return null
    return { filePath: path.join(TMP_DIR, matched), title }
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
