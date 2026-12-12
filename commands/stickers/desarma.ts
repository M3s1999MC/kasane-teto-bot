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

function extractStickerTarget(msg: proto.IWebMessageInfo): StickerMsg | null {
  const main = unwrapMessage(msg.message)
  if (main?.stickerMessage) {
    return main.stickerMessage
  }

  const ctx =
    main?.extendedTextMessage?.contextInfo ||
    main?.stickerMessage?.contextInfo

  const quoted = unwrapMessage(ctx?.quotedMessage)
  if (quoted?.stickerMessage) {
    return quoted.stickerMessage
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
      png: (opts?: { quality?: number }) => {
        toBuffer: () => Promise<Buffer>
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

async function tryStickerToPngWithSharp(webpBuf: Buffer): Promise<Buffer | null> {
  try {
    const sharpFn = await loadOptionalSharp()
    if (!sharpFn) return null
    return await sharpFn(webpBuf).png({ quality: 90 }).toBuffer()
  } catch {
    return null
  }
}

async function tryStickerToPngWithFfmpeg(webpBuf: Buffer): Promise<Buffer | null> {
  const tmpDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'teto-desarma-'))
  const inPath = path.join(tmpDir, 'sticker.webp')
  const outPath = path.join(tmpDir, 'out.png')

  try {
    await fs.promises.writeFile(inPath, webpBuf)
    // -update 1 ayuda cuando el WebP tiene múltiples cuadros para extraer un PNG válido
    await execFileAsync(
      'ffmpeg',
      ['-y', '-i', inPath, '-frames:v', '1', '-update', '1', outPath],
      { timeout: 20_000 }
    )
    if (!fs.existsSync(outPath)) return null
    return await fs.promises.readFile(outPath)
  } catch {
    return null
  } finally {
    await fs.promises.rm(tmpDir, { recursive: true, force: true }).catch(() => {})
  }
}

async function reactWithKnifeOrBread(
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

export const desarmaCommand: BotCommand = {
  name: 'desarma',
  aliases: ['extrae', 'aimg'],
  category: 'Estampas y visual',
  description: 'Saca la imagen de un sticker y la envía como foto.',

  async execute({ sock, chatId, senderId, msg, chatRecord }: CommandContext) {
    const prefix = getChatPrefix(chatRecord)
    const userTag = (senderId || '').split('@')[0] || 'usuario'
    const mentions = senderId ? [senderId] : []
    const quoteOpt = msg ? ({ quoted: msg as never } as const) : undefined

    await reactWithKnifeOrBread(sock, chatId, msg)

    const stickerTarget = extractStickerTarget(msg)
    if (!stickerTarget) {
      await sock.sendMessage(
        chatId,
        {
          text: `¡Hmph! Responde a un sticker con \`${prefix}desarma\` (o \`${prefix}extrae\` / \`${prefix}aimg\`) para sacarle la imagen, @${userTag}.`,
          mentions
        },
        quoteOpt
      )
      return
    }

    const stream = await downloadContentFromMessage(stickerTarget as never, 'sticker')
    const webpBuffer = await streamToBuffer(stream)

    const pngBuffer =
      (await tryStickerToPngWithSharp(webpBuffer)) ||
      (await tryStickerToPngWithFfmpeg(webpBuffer))

    if (!pngBuffer) {
      await sock.sendMessage(
        chatId,
        {
          text: `🌀 No pude desarmar ese sticker a imagen (revisa \`sharp\` o \`ffmpeg\` en el entorno), @${userTag}.`,
          mentions
        },
        quoteOpt
      )
      return
    }

    await sock.sendMessage(
      chatId,
      {
        image: pngBuffer,
        caption: `🥖 Aquí tienes la imagen extraída del sticker, @${userTag}.`,
        mentions
      } as never,
      quoteOpt
    )
  }
}
