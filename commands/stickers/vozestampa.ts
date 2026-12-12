import { execFile } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import {
  downloadContentFromMessage,
  generateWAMessageFromContent,
  proto
} from '@whiskeysockets/baileys'
import { getChatPrefix } from '../../src/core/prefix.js'
import type { BotCommand, CommandContext } from '../../src/types/teto.js'

const execFileAsync = promisify(execFile)

type VideoMsg = NonNullable<proto.IMessage['videoMessage']>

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

function extractVideoTarget(msg: proto.IWebMessageInfo): VideoMsg | null {
  const main = unwrapMessage(msg.message)
  if (main?.videoMessage) {
    return main.videoMessage
  }

  const ctx =
    main?.extendedTextMessage?.contextInfo ||
    main?.videoMessage?.contextInfo ||
    main?.imageMessage?.contextInfo

  const quoted = unwrapMessage(ctx?.quotedMessage)
  if (quoted?.videoMessage) {
    return quoted.videoMessage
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

async function convertVideoToAnimatedWebp(videoBuf: Buffer): Promise<Buffer | null> {
  const tmpDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'teto-ssticker-webp-'))
  const inPath = path.join(tmpDir, 'input.mp4')
  const outPath = path.join(tmpDir, 'sticker.webp')

  try {
    await fs.promises.writeFile(inPath, videoBuf)

    await execFileAsync(
      'ffmpeg',
      [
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
        '65',
        '-compression_level',
        '6',
        '-preset',
        'default',
        '-loop',
        '0',
        '-an',
        '-vsync',
        '0',
        outPath
      ],
      { timeout: 25_000 }
    )

    if (!fs.existsSync(outPath)) return null
    const buf = await fs.promises.readFile(outPath)
    return buf.length > 0 ? buf : null
  } catch {
    return null
  } finally {
    await fs.promises.rm(tmpDir, { recursive: true, force: true }).catch(() => {})
  }
}

async function extractVideoOpusAudio(videoBuf: Buffer): Promise<Buffer | null> {
  const tmpDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'teto-ssticker-ogg-'))
  const inPath = path.join(tmpDir, 'input.mp4')
  const outPath = path.join(tmpDir, 'audio.ogg')

  try {
    await fs.promises.writeFile(inPath, videoBuf)

    await execFileAsync(
      'ffmpeg',
      [
        '-y',
        '-i',
        inPath,
        '-t',
        '4',
        '-vn',
        '-c:a',
        'libopus',
        '-b:a',
        '48k',
        '-ac',
        '1',
        '-ar',
        '48000',
        outPath
      ],
      { timeout: 25_000 }
    )

    if (!fs.existsSync(outPath)) return null
    const buf = await fs.promises.readFile(outPath)
    return buf.length > 0 ? buf : null
  } catch {
    return null
  } finally {
    await fs.promises.rm(tmpDir, { recursive: true, force: true }).catch(() => {})
  }
}

function encodeVarint(value: number): Buffer {
  const bytes: number[] = []
  let v = value >>> 0
  while (v >= 0x80) {
    bytes.push((v & 0x7f) | 0x80)
    v >>>= 7
  }
  bytes.push(v & 0x7f)
  return Buffer.from(bytes)
}

function buildSoundStickerMessage(
  stickerMsgObj: proto.IMessage['stickerMessage'],
  audioMsgObj: proto.IMessage['audioMessage']
): proto.IMessage {
  const encodedSticker = Buffer.from(
    proto.Message.StickerMessage.encode(stickerMsgObj!).finish()
  )
  const encodedAudio = Buffer.from(
    proto.Message.AudioMessage.encode(audioMsgObj!).finish()
  )

  const fieldTag = encodeVarint((26 << 3) | 2)
  const fieldLen = encodeVarint(encodedAudio.length)
  const patchedStickerBytes = Buffer.concat([
    encodedSticker,
    fieldTag,
    fieldLen,
    encodedAudio
  ])

  const decodedPatched = proto.Message.StickerMessage.decode(patchedStickerBytes)
  return { stickerMessage: decodedPatched }
}

async function trySendSoundSticker(
  sock: CommandContext['sock'],
  chatId: string,
  stickerBuffer: Buffer,
  audioBuffer: Buffer,
  msg: proto.IWebMessageInfo | undefined
): Promise<boolean> {
  try {
    const baileysMod = (await import('@whiskeysockets/baileys')) as Record<string, unknown>
    const prepareFn = baileysMod.prepareWAMessageMedia as
      | ((content: Record<string, unknown>, opts: Record<string, unknown>) => Promise<Record<string, unknown>>)
      | undefined
    const uploadHelper = baileysMod.getWAUploadToServer as
      | ((s: unknown, logger?: unknown) => unknown)
      | undefined

    const sockUpload =
      typeof (sock as unknown as { waUploadToServer?: unknown }).waUploadToServer === 'function'
        ? (sock as unknown as { waUploadToServer: unknown }).waUploadToServer
        : typeof uploadHelper === 'function'
          ? uploadHelper(sock, sock.logger)
          : null

    if (!prepareFn || !sockUpload || typeof generateWAMessageFromContent !== 'function') {
      return false
    }

    const stickerPrepared = await prepareFn(
      { sticker: stickerBuffer },
      { upload: sockUpload }
    )
    const audioPrepared = await prepareFn(
      {
        audio: audioBuffer,
        mimetype: 'audio/ogg; codecs=opus',
        ptt: false
      },
      { upload: sockUpload }
    )

    const stickerMsgObj = stickerPrepared.stickerMessage as proto.IMessage['stickerMessage'] | undefined
    const audioMsgObj = audioPrepared.audioMessage as proto.IMessage['audioMessage'] | undefined

    if (!stickerMsgObj || !audioMsgObj) return false

    const combinedMessage = buildSoundStickerMessage(stickerMsgObj, audioMsgObj)
    const waMsg = generateWAMessageFromContent(chatId, combinedMessage as never, {
      userJid: sock.user?.id || '',
      quoted: msg as never
    })

    if (!waMsg.key.id || !waMsg.message) return false

    await sock.relayMessage(chatId, waMsg.message as never, {
      messageId: waMsg.key.id
    } as never)

    return true
  } catch {
    return false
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

export const vozestampaCommand: BotCommand = {
  name: 'vozestampa',
  aliases: ['eco', 'canto'],
  category: 'Estampas y audio',
  description: 'Convierte un video en sticker con audio (sound sticker).',

  async execute({ sock, chatId, senderId, msg, chatRecord }: CommandContext) {
    const prefix = getChatPrefix(chatRecord)
    const userTag = (senderId || '').split('@')[0] || 'usuario'
    const mentions = senderId ? [senderId] : []
    const quoteOpt = msg ? ({ quoted: msg as never } as const) : undefined

    await reactWithBaguette(sock, chatId, msg)

    const videoTarget = extractVideoTarget(msg)
    if (!videoTarget) {
      await sock.sendMessage(
        chatId,
        {
          text: `¡Hmph! Envía un **video** con \`${prefix}vozestampa\` (o \`${prefix}eco\` / \`${prefix}canto\`) en el pie de foto, o responde a un video con el comando, @${userTag}.`,
          mentions
        },
        quoteOpt
      )
      return
    }

    const stream = await downloadContentFromMessage(videoTarget as never, 'video')
    const videoBuffer = await streamToBuffer(stream)

    const [stickerBuffer, audioBuffer] = await Promise.all([
      convertVideoToAnimatedWebp(videoBuffer),
      extractVideoOpusAudio(videoBuffer)
    ])

    if (!stickerBuffer || !audioBuffer) {
      await sock.sendMessage(
        chatId,
        {
          text: `🌀 No pude armar el sticker con audio desde ese video (revisa \`ffmpeg\` con \`libwebp\` y \`libopus\`), @${userTag}.`,
          mentions
        },
        quoteOpt
      )
      return
    }

    const sentNative = await trySendSoundSticker(
      sock,
      chatId,
      stickerBuffer,
      audioBuffer,
      msg
    )

    if (!sentNative) {
      await sock.sendMessage(
        chatId,
        {
          sticker: stickerBuffer
        } as never,
        quoteOpt
      )
      await sock.sendMessage(
        chatId,
        {
          audio: audioBuffer,
          mimetype: 'audio/ogg; codecs=opus',
          ptt: true
        } as never,
        quoteOpt
      )
    }
  }
}
