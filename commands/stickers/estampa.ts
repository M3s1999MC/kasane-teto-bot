import { execFile } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import { downloadContentFromMessage } from '@whiskeysockets/baileys'
import type { proto } from '@whiskeysockets/baileys'
import { getChatPrefix } from '../../src/core/prefix.js'
import type { BotCommand, CommandContext } from '../../src/types/teto.js'

const execFileAsync = promisify(execFile)

type ImageMsg = NonNullable<proto.IMessage['imageMessage']>
type VideoMsg = NonNullable<proto.IMessage['videoMessage']>

type MediaTarget =
  | { kind: 'image'; message: ImageMsg }
  | { kind: 'video'; message: VideoMsg }

function unwrapMessage(m: proto.IMessage | null | undefined): proto.IMessage | null | undefined {
  if (!m) return m
  return (
    m.ephemeralMessage?.message ||
    m.viewOnceMessage?.message ||
    m.viewOnceMessageV2?.message ||
    m.viewOnceMessageV2Extension?.message ||
    m
  )
}

function extractMediaTarget(msg: proto.IWebMessageInfo): MediaTarget | null {
  const main = unwrapMessage(msg.message)
  if (main?.imageMessage) {
    return { kind: 'image', message: main.imageMessage }
  }
  if (main?.videoMessage) {
    return { kind: 'video', message: main.videoMessage }
  }

  const ctx =
    main?.extendedTextMessage?.contextInfo ||
    main?.imageMessage?.contextInfo ||
    main?.videoMessage?.contextInfo

  const quoted = unwrapMessage(ctx?.quotedMessage)
  if (quoted?.imageMessage) {
    return { kind: 'image', message: quoted.imageMessage }
  }
  if (quoted?.videoMessage) {
    return { kind: 'video', message: quoted.videoMessage }
  }

  return null
}

async function streamToBuffer(stream: AsyncIterable<Uint8Array>): Promise<Buffer> {
  const chunks: Buffer[] = []
  for await (const chunk of stream) {
    chunks.push(Buffer.from(chunk))
  }
  return Buffer.concat(chunks)
}

async function loadOptionalSharp(): Promise<
  | ((
      buf: Buffer,
      opts?: { animated?: boolean }
    ) => {
      resize: (
        w: number,
        h: number,
        opts?: { fit?: string; background?: Record<string, number> }
      ) => {
        webp: (opts?: { quality?: number; lossless?: boolean }) => {
          toBuffer: () => Promise<Buffer>
        }
      }
    })
  | null
> {
  try {
    const dynamicImport = new Function('specifier', 'return import(specifier)') as (
      specifier: string
    ) => Promise<{ default?: unknown }>
    const mod = await dynamicImport('sharp')
    const candidate = mod?.default || mod
    return typeof candidate === 'function'
      ? (candidate as ReturnType<typeof loadOptionalSharp> extends Promise<infer R> ? NonNullable<R> : never)
      : null
  } catch {
    return null
  }
}

async function tryConvertWithSharp(input: Buffer, isAnimated: boolean): Promise<Buffer | null> {
  try {
    const sharpFn = await loadOptionalSharp()
    if (!sharpFn) return null

    return await sharpFn(input, isAnimated ? { animated: true } : undefined)
      .resize(512, 512, {
        fit: 'contain',
        background: { r: 0, g: 0, b: 0, alpha: 0 }
      })
      .webp({ quality: 80 })
      .toBuffer()
  } catch {
    return null
  }
}

async function tryConvertWithFfmpeg(input: Buffer, kind: 'image' | 'video'): Promise<Buffer | null> {
  const tmpDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'teto-estampa-'))
  const inExt = kind === 'image' ? 'img' : 'vid'
  const inPath = path.join(tmpDir, `input.${inExt}`)
  const outPath = path.join(tmpDir, 'output.webp')

  try {
    await fs.promises.writeFile(inPath, input)

    const args =
      kind === 'image'
        ? [
            '-y',
            '-i',
            inPath,
            '-vf',
            'scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000',
            '-vcodec',
            'libwebp',
            '-loop',
            '0',
            '-preset',
            'picture',
            '-an',
            '-vsync',
            '0',
            outPath
          ]
        : [
            '-y',
            '-i',
            inPath,
            '-t',
            '5',
            '-vf',
            'fps=12,scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000',
            '-vcodec',
            'libwebp',
            '-loop',
            '0',
            '-preset',
            'default',
            '-an',
            '-vsync',
            '0',
            outPath
          ]

    await execFileAsync('ffmpeg', args, { timeout: 25_000 })
    if (!fs.existsSync(outPath)) return null
    return await fs.promises.readFile(outPath)
  } catch {
    return null
  } finally {
    await fs.promises.rm(tmpDir, { recursive: true, force: true }).catch(() => {})
  }
}

export const estampaCommand: BotCommand = {
  name: 'estampa',
  aliases: ['cromo', 'fichaimg'],
  category: 'Estampas y visual',
  description: 'Convierte una imagen, GIF o clip corto en sticker de WhatsApp.',

  async execute({ sock, chatId, senderId, msg, chatRecord }: CommandContext) {
    const prefix = getChatPrefix(chatRecord)
    const userTag = (senderId || '').split('@')[0] || 'usuario'
    const mentions = senderId ? [senderId] : []
    const quoteOpt = msg ? ({ quoted: msg as never } as const) : undefined

    const target = extractMediaTarget(msg)
    if (!target) {
      await sock.sendMessage(
        chatId,
        {
          text: `¡Hmph! Responde a una imagen o clip con \`${prefix}estampa\`, o envíala con el comando en el pie de foto, @${userTag}.`,
          mentions
        },
        quoteOpt
      )
      return
    }

    const downloadType = target.kind === 'image' ? 'image' : 'video'
    const stream = await downloadContentFromMessage(
      target.message as never,
      downloadType
    )
    const rawBuffer = await streamToBuffer(stream)

    const isAnimatedVideo = target.kind === 'video'
    let webpBuffer = isAnimatedVideo
      ? await tryConvertWithFfmpeg(rawBuffer, 'video')
      : (await tryConvertWithSharp(rawBuffer, false)) ||
        (await tryConvertWithFfmpeg(rawBuffer, 'image'))

    if (!webpBuffer) {
      await sock.sendMessage(
        chatId,
        {
          text: `🌀 No pude convertir la imagen a WebP porque falta \`ffmpeg\` o \`sharp\` en el entorno, @${userTag}.`,
          mentions
        },
        quoteOpt
      )
      return
    }

    await sock.sendMessage(
      chatId,
      {
        sticker: webpBuffer
      } as never,
      quoteOpt
    )
  }
}
