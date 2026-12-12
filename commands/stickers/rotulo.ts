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
type StickerMsg = NonNullable<proto.IMessage['stickerMessage']>

type RotuloTarget =
  | { kind: 'image'; message: ImageMsg }
  | { kind: 'sticker'; message: StickerMsg }

function unwrapMessage(
  m: proto.IMessage | null | undefined
): proto.IMessage | null | undefined {
  if (!m) return m
  return (
    m.ephemeralMessage?.message ||
    m.viewOnceMessage?.message ||
    m.viewOnceMessageV2?.message ||
    m.viewOnceMessageV2Extension?.message ||
    m
  )
}

function extractRotuloTarget(msg: proto.IWebMessageInfo): RotuloTarget | null {
  const main = unwrapMessage(msg.message)
  if (main?.imageMessage) {
    return { kind: 'image', message: main.imageMessage }
  }
  if (main?.stickerMessage) {
    return { kind: 'sticker', message: main.stickerMessage }
  }

  const ctx =
    main?.extendedTextMessage?.contextInfo ||
    main?.imageMessage?.contextInfo ||
    main?.stickerMessage?.contextInfo

  const quoted = unwrapMessage(ctx?.quotedMessage)
  if (quoted?.imageMessage) {
    return { kind: 'image', message: quoted.imageMessage }
  }
  if (quoted?.stickerMessage) {
    return { kind: 'sticker', message: quoted.stickerMessage }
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

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function wrapTextLines(text: string, maxCharsPerLine: number, maxLines = 3): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return []

  const lines: string[] = []
  let current = ''

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word
    if (candidate.length <= maxCharsPerLine) {
      current = candidate
    } else {
      if (current) lines.push(current)
      current = word.length > maxCharsPerLine ? word.slice(0, maxCharsPerLine) : word
      if (lines.length >= maxLines) break
    }
  }

  if (lines.length < maxLines && current) {
    lines.push(current)
  }

  return lines.slice(0, maxLines)
}

async function loadOptionalSharp(): Promise<
  | ((
      buf: Buffer,
      opts?: { animated?: boolean }
    ) => {
      metadata: () => Promise<{ width?: number; height?: number }>
      resize: (
        w: number,
        h: number,
        opts?: { fit?: string; background?: Record<string, number> }
      ) => {
        png: (opts?: { quality?: number }) => { toBuffer: () => Promise<Buffer> }
        webp: (opts?: { quality?: number }) => { toBuffer: () => Promise<Buffer> }
        composite: (
          overlays: Array<{ input: Buffer; top?: number; left?: number }>
        ) => {
          png: (opts?: { quality?: number }) => { toBuffer: () => Promise<Buffer> }
          webp: (opts?: { quality?: number }) => { toBuffer: () => Promise<Buffer> }
        }
      }
      composite: (
        overlays: Array<{ input: Buffer; top?: number; left?: number }>
      ) => {
        png: (opts?: { quality?: number }) => { toBuffer: () => Promise<Buffer> }
        webp: (opts?: { quality?: number }) => { toBuffer: () => Promise<Buffer> }
      }
      png: (opts?: { quality?: number }) => { toBuffer: () => Promise<Buffer> }
      webp: (opts?: { quality?: number }) => { toBuffer: () => Promise<Buffer> }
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
      ? (candidate as ReturnType<typeof loadOptionalSharp> extends Promise<infer R>
          ? NonNullable<R>
          : never)
      : null
  } catch {
    return null
  }
}

function buildCaptionSvgOverlay(width: number, height: number, captionText: string): Buffer {
  const safeW = Math.max(256, width)
  const safeH = Math.max(256, height)
  const fontSize = Math.max(22, Math.min(44, Math.round(safeW / 15)))
  const lineHeight = Math.round(fontSize * 1.25)
  const maxChars = Math.max(12, Math.floor((safeW * 0.86) / (fontSize * 0.56)))
  const lines = wrapTextLines(captionText, maxChars, 3)

  const padY = Math.round(fontSize * 0.55)
  const bannerHeight = lines.length * lineHeight + padY * 2
  const bannerY = Math.max(0, safeH - bannerHeight)
  const firstTextY = bannerY + padY + fontSize * 0.82

  const tspans = lines
    .map((line, idx) => {
      const dy = idx === 0 ? firstTextY : lineHeight
      const attr = idx === 0 ? `y="${dy}"` : `dy="${dy}"`
      return `<tspan x="${Math.round(safeW / 2)}" ${attr}>${escapeXml(line)}</tspan>`
    })
    .join('')

  const svg = `
<svg width="${safeW}" height="${safeH}" viewBox="0 0 ${safeW} ${safeH}" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="${bannerY}" width="${safeW}" height="${bannerHeight}" fill="rgba(18, 10, 16, 0.78)" />
  <line x1="0" y1="${bannerY}" x2="${safeW}" y2="${bannerY}" stroke="#e11d48" stroke-width="3" />
  <text
    text-anchor="middle"
    fill="#ffffff"
    stroke="#140c12"
    stroke-width="${Math.max(1.5, fontSize / 14)}"
    paint-order="stroke fill"
    font-family="DejaVu Sans, Arial, Helvetica, sans-serif"
    font-size="${fontSize}"
    font-weight="700"
  >${tspans}</text>
</svg>`.trim()

  return Buffer.from(svg, 'utf8')
}

async function renderRotuloWithSharp(
  inputBuf: Buffer,
  captionText: string,
  outputKind: 'image' | 'sticker'
): Promise<Buffer | null> {
  try {
    const sharpFn = await loadOptionalSharp()
    if (!sharpFn) return null

    const base = sharpFn(inputBuf)
    const meta = await base.metadata()
    let width = meta.width || 512
    let height = meta.height || 512

    if (outputKind === 'sticker') {
      width = 512
      height = 512
    }

    const svgOverlay = buildCaptionSvgOverlay(width, height, captionText)

    if (outputKind === 'sticker') {
      return await sharpFn(inputBuf)
        .resize(512, 512, {
          fit: 'contain',
          background: { r: 0, g: 0, b: 0, alpha: 0 }
        })
        .composite([{ input: svgOverlay, top: 0, left: 0 }])
        .webp({ quality: 82 })
        .toBuffer()
    }

    return await sharpFn(inputBuf)
      .composite([{ input: svgOverlay, top: 0, left: 0 }])
      .png({ quality: 90 })
      .toBuffer()
  } catch {
    return null
  }
}

function escapeFfmpegDrawtext(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/:/g, '\\:')
    .replace(/'/g, "\\'")
    .replace(/%/g, '\\%')
    .replace(/\[/g, '\\[')
    .replace(/\]/g, '\\]')
}

async function renderRotuloWithFfmpeg(
  inputBuf: Buffer,
  inputKind: 'image' | 'sticker',
  outputKind: 'image' | 'sticker',
  captionText: string
): Promise<Buffer | null> {
  const tmpDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'teto-rotulo-'))
  const inExt = inputKind === 'sticker' ? 'webp' : 'img'
  const outExt = outputKind === 'sticker' ? 'webp' : 'png'
  const inPath = path.join(tmpDir, `input.${inExt}`)
  const outPath = path.join(tmpDir, `output.${outExt}`)

  try {
    await fs.promises.writeFile(inPath, inputBuf)

    const lines = wrapTextLines(captionText, outputKind === 'sticker' ? 22 : 34, 3)
    const wrappedForDraw = escapeFfmpegDrawtext(lines.join('\n'))
    const fontSize = outputKind === 'sticker' ? 28 : 34
    const boxH = Math.max(54, lines.length * (fontSize + 8) + 20)

    const baseFilter =
      outputKind === 'sticker'
        ? 'scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000'
        : 'scale=iw:ih'

    const vf = `${baseFilter},drawbox=x=0:y=ih-${boxH}:w=iw:h=${boxH}:color=0x120a10@0.78:t=fill,drawtext=text='${wrappedForDraw}':fontcolor=white:fontsize=${fontSize}:borderw=2:bordercolor=0x140c12:x=(w-text_w)/2:y=h-${boxH}+10`

    const args =
      outputKind === 'sticker'
        ? [
            '-y',
            '-i',
            inPath,
            '-vf',
            vf,
            '-vcodec',
            'libwebp',
            '-q:v',
            '80',
            '-loop',
            '0',
            '-an',
            '-vsync',
            '0',
            outPath
          ]
        : [
            '-y',
            '-i',
            inPath,
            '-vf',
            vf,
            '-frames:v',
            '1',
            '-update',
            '1',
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

async function reactWithBaguette(
  sock: CommandContext['sock'],
  chatId: string,
  msg: proto.IWebMessageInfo | undefined
): Promise<void> {
  const key = msg?.key
  if (!key?.id) return
  try {
    await sock.sendMessage(chatId, {
      react: {
        text: '🥖',
        key
      }
    } as never)
  } catch {
    // Ignorar si no se puede reaccionar
  }
}

export const rotuloCommand: BotCommand = {
  name: 'rotulo',
  aliases: ['pie', 'leyenda'],
  category: 'Estampas y visual',
  description: 'Añade un texto o leyenda en la parte inferior de una imagen o sticker.',

  async execute({ sock, chatId, senderId, msg, rawArgs, chatRecord }: CommandContext) {
    const prefix = getChatPrefix(chatRecord)
    const userTag = (senderId || '').split('@')[0] || 'usuario'
    const mentions = senderId ? [senderId] : []
    const quoteOpt = msg ? ({ quoted: msg as never } as const) : undefined

    await reactWithBaguette(sock, chatId, msg)

    const captionText = (rawArgs || '').trim()
    if (!captionText) {
      await sock.sendMessage(
        chatId,
        {
          text: `🥖 Escribe el texto para el rótulo. Ejemplo: \`${prefix}rotulo ¡Pan francés recién salido!\` respondiendo a una imagen o sticker, @${userTag}.`,
          mentions
        },
        quoteOpt
      )
      return
    }

    const target = extractRotuloTarget(msg)
    if (!target) {
      await sock.sendMessage(
        chatId,
        {
          text: `¡Hmph! Responde a una **imagen** o **sticker** con \`${prefix}rotulo <texto>\` (o \`${prefix}pie\` / \`${prefix}leyenda\`), @${userTag}.`,
          mentions
        },
        quoteOpt
      )
      return
    }

    const mediaType = target.kind === 'image' ? 'image' : 'sticker'
    const stream = await downloadContentFromMessage(target.message as never, mediaType)
    const inputBuffer = await streamToBuffer(stream)

    const outputKind: 'image' | 'sticker' = target.kind === 'sticker' ? 'sticker' : 'image'

    const renderedBuffer =
      (await renderRotuloWithSharp(inputBuffer, captionText, outputKind)) ||
      (await renderRotuloWithFfmpeg(inputBuffer, target.kind, outputKind, captionText))

    if (!renderedBuffer) {
      await sock.sendMessage(
        chatId,
        {
          text: `🌀 No pude añadir el rótulo (revisa si \`sharp\` o \`ffmpeg\` está disponible en el entorno), @${userTag}.`,
          mentions
        },
        quoteOpt
      )
      return
    }

    if (outputKind === 'sticker') {
      await sock.sendMessage(
        chatId,
        {
          sticker: renderedBuffer
        } as never,
        quoteOpt
      )
    } else {
      await sock.sendMessage(
        chatId,
        {
          image: renderedBuffer,
          caption: `🥖 Rótulo puesto, @${userTag}.`,
          mentions
        } as never,
        quoteOpt
      )
    }
  }
}
