import type { CommandContext } from '../types/teto.js'

export function getUserTag(senderId?: string): string {
  return (senderId || '').split('@')[0] || 'panadero'
}

export async function sendTetoReply(
  { sock, chatId, senderId, msg }: CommandContext,
  text: string
): Promise<void> {
  await sock.sendMessage(
    chatId,
    {
      text,
      mentions: senderId ? [senderId] : []
    },
    msg ? { quoted: msg as never } : undefined
  )
}

export function pickRandom<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)]!
}
