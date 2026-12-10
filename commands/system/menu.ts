import fs from 'node:fs'
import path from 'node:path'
import type { WASocket, proto } from '@whiskeysockets/baileys'
import { getChatPrefix } from '../../src/core/prefix.js'

export type TetoMood =
  | 'tsundere_animada'
  | 'dramatica'
  | 'alegre'
  | 'cansada'
  | 'sarcástica'
  | 'cercana'

export interface ChatRecord {
  prefix?: string
  muted?: boolean
  mood?: TetoMood | string
  history?: Array<{ role: 'user' | 'teto'; text: string; ts: number }>
}

export interface UserRecord {
  nickname?: string | null
  affection?: number
  memories?: string[]
}

export interface BotStore {
  chats?: Record<string, ChatRecord>
  users?: Record<string, UserRecord>
}

export interface CommandContext {
  sock: WASocket
  chatId: string
  senderId: string
  msg?: proto.IWebMessageInfo
  rawArgs?: string
  chatRecord?: ChatRecord
  userRecord?: UserRecord
  store?: BotStore
}

export interface MenuSection {
  id: string
  label: string
  aliases: string[]
  content: string
}

const MEDIA_DIR = path.resolve(process.cwd(), 'media')
const PTV_PATH = path.join(MEDIA_DIR, 'ptv_teto.mp4')
const MENU_IMAGE_CANDIDATES = [
  path.join(MEDIA_DIR, 'images', 'teto_repertorio.png'),
  path.join(MEDIA_DIR, 'teto_repertorio.png')
]

const TETO_TOP = '╭── 🌀 🥖 ── ♦ ── 🥖 🌀 ──╮'
const TETO_MID = '├── 🌀 ─────────────────── 🌀 ──┤'
const TETO_BOT = '╰── 🥖 🌀 ── ♦ ── 🌀 🥖 ──╯'

function resolveMenuImagePath(): string | null {
  for (const candidate of MENU_IMAGE_CANDIDATES) {
    if (fs.existsSync(candidate)) return candidate
  }
  return null
}

async function sendOptionalPtv(
  sock: WASocket,
  chatId: string,
  msg?: proto.IWebMessageInfo
): Promise<void> {
  if (!fs.existsSync(PTV_PATH)) return
  const videoBuffer = await fs.promises.readFile(PTV_PATH)
  await sock.sendMessage(
    chatId,
    { video: videoBuffer, ptv: true },
    msg ? { quoted: msg as never } : undefined
  )
}

async function sendMenuImageOrText(
  sock: WASocket,
  chatId: string,
  captionText: string,
  mentions: string[] = [],
  msg?: proto.IWebMessageInfo
) {
  const imagePath = resolveMenuImagePath()
  if (imagePath) {
    const imageBuffer = await fs.promises.readFile(imagePath)
    return sock.sendMessage(
      chatId,
      { image: imageBuffer, caption: captionText, mentions },
      msg ? { quoted: msg as never } : undefined
    )
  }

  return sock.sendMessage(
    chatId,
    { text: captionText, mentions },
    msg ? { quoted: msg as never } : undefined
  )
}

export const menuCommand = {
  name: 'repertorio',
  aliases: ['cartel', 'indice'],
  category: 'Sistema, prefijo y control',
  description: 'Envía PTV (si existe), imagen de repertorio y el menú o sección de Kasane Teto.',

  async execute({ sock, chatId, senderId, msg, rawArgs, chatRecord, userRecord }: CommandContext) {
    const prefix = getChatPrefix(chatRecord)
    const userTag = (senderId || '').split('@')[0]
    const mood = chatRecord?.mood || 'tsundere_animada'
    const affection = userRecord?.affection ?? 10
    const query = (rawArgs || '').trim()

    await sendOptionalPtv(sock, chatId, msg)

    const fallbackText = [
      TETO_TOP,
      '♦ *KASANE TETO · REPERTORIO*',
      `¡Hmph! Aquí tienes tu consulta, @${userTag} *(prefijo: \`${prefix}\` · humor: ${mood} · afinidad: ${affection})*.`,
      TETO_MID,
      query ? `Sección solicitada: *${query}*` : 'Repertorio general de 10 secciones.',
      TETO_BOT
    ].join('\n')

    await sendMenuImageOrText(sock, chatId, fallbackText, senderId ? [senderId] : [], msg)
  }
}
