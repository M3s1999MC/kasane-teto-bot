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

interface StickerMetadata {
  packName: string
  authorName: string
}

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
      ? (candidate as ReturnType<typeof loadOptionalSharp> extends Promise<infer R>
          ? NonNullable<R>
          : never)
      : null
  } catch {
    return null
  }
}

async function tryConvertWithSharp(input: Buffer): Promise<Buffer | null> {
  try {
    const sharpFn = await loadOptionalSharp()
    if (!sharpFn) return null

    return await sharpFn(input)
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
        : [
            '-y',
            '-i',
            inPath,
            '-t',
            '4',
            '-vf',
            'fps=10,scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000',
            '-vcodec',
            'libwebp',
            '-q:v',
            '70',
            '-preset',
            'default',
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

function isValidWebp(buf: Buffer): boolean {
  return (
    buf.length >= 16 &&
    buf.toString('ascii', 0, 4) === 'RIFF' &&
    buf.toString('ascii', 8, 12) === 'WEBP'
  )
}

function buildWhatsappStickerExif(meta: StickerMetadata): Buffer {
  const jsonPayload = Buffer.from(
    JSON.stringify({
      'sticker-pack-id': 'kasane-teto-bot',
      'sticker-pack-name': meta.packName.slice(0, 90),
      'sticker-pack-publisher': meta.authorName.slice(0, 90),
      emojis: ['🥖']
    }),
    'utf8'
  )

  const lenBuf = Buffer.alloc(4)
  lenBuf.writeUInt32LE(jsonPayload.length, 0)

  const tiffHeader = Buffer.from([
    0x49, 0x49, 0x2a, 0x00,
    0x08, 0x00, 0x00, 0x00,
    0x01, 0x00,
    0x41, 0x57,
    0x07, 0x00,
    ...lenBuf,
    0x1a, 0x00, 0x00, 0x00
  ])

  return Buffer.concat([Buffer.from('Exif\0\0', 'ascii'), tiffHeader, jsonPayload])
}

function injectWebpExif(webpBuffer: Buffer, exifData: Buffer): Buffer {
  if (!isValidWebp(webpBuffer)) return webpBuffer

  const hasVp8x = webpBuffer.toString('ascii', 12, 16) === 'VP8X'
  const chunks: Buffer[] = []
  let offset = 12

  while (offset + 8 <= webpBuffer.length) {
    const fourCC = webpBuffer.toString('ascii', offset, offset + 4)
    const chunkSize = webpBuffer.readUInt32LE(offset + 4)
    const paddedSize = chunkSize + (chunkSize % 2)
    const nextOffset = offset + 8 + paddedSize

    if (nextOffset > webpBuffer.length) break

    if (fourCC !== 'EXIF') {
      const chunkSlice = Buffer.from(webpBuffer.subarray(offset, nextOffset))
      if (fourCC === 'VP8X' && chunkSize >= 10) {
        chunkSlice[8] = (chunkSlice[8] ?? 0) | 0x08
      }
      chunks.push(chunkSlice)
    }

    offset = nextOffset
  }

  if (!hasVp8x) {
    return webpBuffer
  }

  const exifHeader = Buffer.alloc(8)
  exifHeader.write('EXIF', 0, 'ascii')
  exifHeader.writeUInt32LE(exifData.length, 4)
  const exifPadding = exifData.length % 2 === 1 ? Buffer.from([0x00]) : Buffer.alloc(0)
  chunks.push(Buffer.concat([exifHeader, exifData, exifPadding]))

  const body = Buffer.concat(chunks)
  const riffHeader = Buffer.alloc(12)
  riffHeader.write('RIFF', 0, 'ascii')
  riffHeader.writeUInt32LE(4 + body.length, 4)
  riffHeader.write('WEBP', 8, 'ascii')

  return Buffer.concat([riffHeader, body])
}

async function resolveStickerMetadata(
  sock: CommandContext['sock'],
  chatId: string,
  senderId: string,
  msg: proto.IWebMessageInfo
): Promise<StickerMetadata> {
  const botName = (process.env.BOT_NAME || sock.user?.name || 'Kasane Teto').trim()
  const requesterName = (
    msg?.pushName ||
    (senderId || '').split('@')[0] ||
    'Usuario'
  ).trim()

  const isGroup = chatId.endsWith('@g.us')
  let groupLabel = 'Chat privado'

  if (isGroup) {
    try {
      const meta = await sock.groupMetadata(chatId)
      const subject = (meta?.subject || 'Grupo').trim()
      const memberCount = Array.isArray(meta?.participants)
        ? meta.participants.length
        : meta?.size
      groupLabel =
        typeof memberCount === 'number' && memberCount > 0
          ? `${subject} (${memberCount} miembros)`
          : subject
    } catch {
      groupLabel = 'Grupo'
    }
  }

  return {
    packName: `${botName} · ${groupLabel}`,
    authorName: `Pedido por: ${requesterName}`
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
    // Si falla la reacción en algún chat o cliente, continuamos normal
  }
}

async function updateProgressMessage(
  sock: CommandContext['sock'],
  chatId: string,
  statusMsg: unknown,
  newText: string,
  mentions: string[]
): Promise<void> {
  const key = (statusMsg as { key?: proto.IMessageKey } | undefined)?.key
  if (!key?.id) return
  try {
    await sock.sendMessage(chatId, {
      text: newText,
      mentions,
      edit: key
    } as never)
  } catch {
    // Si el cliente o versión no soporta edición, ignoramos sin interrumpir el flujo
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

    await reactWithBaguette(sock, chatId, msg)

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

    const isAnimatedVideo = target.kind === 'video'
    let statusMsg: unknown = null

    try {
      statusMsg = await sock.sendMessage(
        chatId,
        {
          text: isAnimatedVideo
            ? `🌀🥖 *Kasane Teto* está horneando tu sticker animado (clip/GIF)... un momento, @${userTag}.`
            : `🌀🥖 *Kasane Teto* está preparando tu sticker... aguanta un segundo, @${userTag}.`,
          mentions
        },
        quoteOpt
      )
    } catch {
      statusMsg = null
    }

    const downloadType = target.kind === 'image' ? 'image' : 'video'
    const stream = await downloadContentFromMessage(
      target.message as never,
      downloadType
    )
    const rawBuffer = await streamToBuffer(stream)

    await updateProgressMessage(
      sock,
      chatId,
      statusMsg,
      isAnimatedVideo
        ? `🌀🥖 Convirtiendo cuadros del clip a WebP... no te desesperes, @${userTag}.`
        : `🌀🥖 Ajustando tamaño y formato del sticker... @${userTag}.`,
      mentions
    )

    const webpBuffer = isAnimatedVideo
      ? await tryConvertWithFfmpeg(rawBuffer, 'video')
      : (await tryConvertWithSharp(rawBuffer)) ||
        (await tryConvertWithFfmpeg(rawBuffer, 'image'))

    if (!webpBuffer || !isValidWebp(webpBuffer)) {
      await updateProgressMessage(
        sock,
        chatId,
        statusMsg,
        `❌ No pude convertir la imagen o clip a WebP válido (revisa si \`ffmpeg\` está instalado en el entorno), @${userTag}.`,
        mentions
      )
      return
    }

    const metadata = await resolveStickerMetadata(sock, chatId, senderId, msg)
    const exifBuffer = buildWhatsappStickerExif(metadata)
    const finalStickerBuffer = injectWebpExif(webpBuffer, exifBuffer)

    await updateProgressMessage(
      sock,
      chatId,
      statusMsg,
      `🥖 ¡Listo! Aquí sale tu estampa recién horneada, @${userTag}.`,
      mentions
    )

    await sock.sendMessage(
      chatId,
      {
        sticker: finalStickerBuffer
      } as never,
      quoteOpt
    )
  }
}
