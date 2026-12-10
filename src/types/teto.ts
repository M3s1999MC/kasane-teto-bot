import type { WASocket, proto } from '@whiskeysockets/baileys'

export type TetoMood =
  | 'tsundere_animada'
  | 'dramatica'
  | 'alegre'
  | 'cansada'
  | 'sarcástica'
  | 'cercana'

export interface HistoryEntry {
  role: 'user' | 'teto'
  text: string
  ts: number
}

export interface ChatRecord {
  prefix: string
  muted: boolean
  mood: TetoMood | string
  history: HistoryEntry[]
}

export interface UserRecord {
  nickname: string | null
  affection: number
  memories: string[]
}

export interface DbState {
  meta: {
    version: number
    createdAt: string
    updatedAt: string
  }
  chats: Record<string, ChatRecord>
  users: Record<string, UserRecord>
}

export interface CommandContext {
  sock: WASocket
  chatId: string
  senderId: string
  msg: proto.IWebMessageInfo
  rawArgs: string
  chatRecord: ChatRecord
  userRecord: UserRecord
  store: DbState
}

export interface BotCommand {
  name: string
  aliases?: string[]
  category: string
  description: string
  execute: (ctx: CommandContext) => Promise<void> | void
}

export interface MenuSection {
  id: string
  label: string
  aliases: string[]
  content: string
}
