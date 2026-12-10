import fs from 'node:fs'
import type { WASocket, proto } from '@whiskeysockets/baileys'

export interface SendTextOptions {
  mentions?: string[]
  quoted?: proto.IWebMessageInfo
}

export interface SendImageOptions {
  caption?: string
  mentions?: string[]
  quoted?: proto.IWebMessageInfo
}

export interface SendPtvOptions {
  quoted?: proto.IWebMessageInfo
}

export async function sendTetoText(
  sock: WASocket,
  chatId: string,
  text: string,
  options: SendTextOptions = {}
) {
  return sock.sendMessage(
    chatId,
    {
      text,
      mentions: options.mentions
    },
    options.quoted ? { quoted: options.quoted as never } : undefined
  )
}

export async function sendTetoImage(
  sock: WASocket,
  chatId: string,
  imagePathOrBuffer: string | Buffer,
  options: SendImageOptions = {}
) {
  const buffer =
    typeof imagePathOrBuffer === 'string'
      ? await fs.promises.readFile(imagePathOrBuffer)
      : imagePathOrBuffer

  return sock.sendMessage(
    chatId,
    {
      image: buffer,
      caption: options.caption,
      mentions: options.mentions
    },
    options.quoted ? { quoted: options.quoted as never } : undefined
  )
}

export async function sendTetoPtv(
  sock: WASocket,
  chatId: string,
  videoPathOrBuffer: string | Buffer,
  options: SendPtvOptions = {}
) {
  const buffer =
    typeof videoPathOrBuffer === 'string'
      ? await fs.promises.readFile(videoPathOrBuffer)
      : videoPathOrBuffer

  return sock.sendMessage(
    chatId,
    {
      video: buffer,
      ptv: true
    },
    options.quoted ? { quoted: options.quoted as never } : undefined
  )
}
