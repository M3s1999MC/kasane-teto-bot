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

type StickerMsg = NonNullable<proto.IMessage['stickerMessage']>
type ImageMsg = NonNullable<proto.IMessage['imageMessage']>

type MirrorTarget =
  | { kind: 'sticker'; message: StickerMsg }
  | { kind: 'image'; message: ImageMsg }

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

function extractMirrorTarget(msg: proto.IWebMessageInfo): MirrorTarget | null {
  const main = unwrapMessage(msg.message)
  if (main?.stickerMessage) {
    return { kind: 'sticker', message: main.stickerMessage }
  }
  if (main?.imageMessage) {
    return { kind: 'image', message: main.imageMessage }
  }

  const ctx =
    main?.extendedTextMessage?.contextInfo ||
    main?.stickerMessage?.contextInfo ||
    main?.imageMessage?.contextInfo

  const quoted = unwrapMessage(ctx?.quotedMessage)
  if (quoted?.stickerMessage) {
    return { kind: 'sticker', message: quoted.stickerMessage }
  }
  if (quoted?.imageMessage) {
    return { kind: 'image', message: quoted.imageMessage }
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
      flop: () => {
        resize: (
          w: number,
          h: number,
          opts?: { fit?: string; background?: Record<string, number> }
        ) => {
          webp: (opts?: { quality?: number }) => {
            toBuffer: () => Promise<Buffer>
          }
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
      ? (candidate as ReturnType<typeof loadOptionalSharp> extends Promise<infer R>
          ? NonNullable<R>
          : never)
      : null
  } catch {
    return null
  }
}

async function flipWithSharp(inputBuf: Buffer): Promise<Buffer | null> {
  try {
    const sharpFn = await loadOptionalSharp()
    if (!sharpFn) return null

    return await sharpFn(inputBuf)
      .flop()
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

async function flipWithFfmpeg(inputBuf: Buffer, kind: 'sticker' | 'image'): Promise<Buffer | null> {
  const tmpDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'teto-espejo-'))
  const inExt = kind === 'sticker' ? 'webp' : 'img'
  const inPath = path.join(tmpDir, `input.${inExt}`)
  const outPath = path.join(tmpDir, 'output.webp')

  try {
    await fs.promises.writeFile(inPath, inputBuf)

    const args = [
      '-y',
      '-i',
      inPath,
      '-vf',
      'hflip,scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000',
      '-vcodec',
      'libwebp',
      '-q:v',
      '80',
      '-preset',
      'picture',
      '-loop',
      '0',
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

export const espejoCommand: BotCommand = {
  name: 'espejo',
  aliases: ['voltea', 'reflejo'],
  category: 'Estampas y visual',
  description: 'Voltea horizontalmente un sticker o imagen y lo devuelve como sticker.',

  async execute({ sock, chatId, senderId, msg, chatRecord }: CommandContext) {
    const prefix = getChatPrefix(chatRecord)
    const userTag = (senderId || '').split('@')[0] || 'usuario'
    const mentions = senderId ? [senderId] : []
    const quoteOpt = msg ? ({ quoted: msg as never } as const) : undefined

    await reactWithBaguette(sock, chatId, msg)

    const target = extractMirrorTarget(msg)
    if (!target) {
      await sock.sendMessage(
        chatId,
        {
          text: `¡Hmph! Responde a un sticker o imagen con \`${prefix}espejo\` (o \`${prefix}voltea\` / \`${prefix}reflejo\`) para voltearlo horizontalmente, @${userTag}.`,
          mentions
        },
        quoteOpt
      )
      return
    }

    const mediaType = target.kind === 'sticker' ? 'sticker' : 'image'
    const stream = await downloadContentFromMessage(target.message as never, mediaType)
    const rawBuffer = await streamToBuffer(stream)

    const flippedSticker =
      (await flipWithSharp(rawBuffer)) ||
      (await flipWithFfmpeg(rawBuffer, target.kind))

    if (!flippedSticker) {
      await sock.sendMessage(
        chatId,
        {
          text: `🌀 No pude voltear ese sticker o imagen (revisa si \`sharp\` o \`ffmpeg\` está disponible), @${userTag}.`,
          mentions
        },
        quoteOpt
      )
      return
    }

    await sock.sendMessage(
      chatId,
      {
        sticker: flippedSticker
      } as never,
      quoteOpt
    )
  }
}
