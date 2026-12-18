import type { CommandContext } from '../types/teto.js'

export interface SynthProfile {
  id: string
  nombre: string
  motor: 'UTAU' | 'VOCALOID' | 'Híbrido'
  firma: string
}

export const SYNTH_PROFILES: readonly SynthProfile[] = [
  { id: 'teto_utau', nombre: 'Kasane Teto', motor: 'UTAU', firma: '55 baguettes y rulos rojos' },
  { id: 'miku', nombre: 'Hatsune Miku', motor: 'VOCALOID', firma: 'Cebolla verde y escenario digital' },
  { id: 'rin_len', nombre: 'Kagamine Rin & Len', motor: 'VOCALOID', firma: 'Dúo energético y chispas' },
  { id: 'luka', nombre: 'Megurine Luka', motor: 'VOCALOID', firma: 'Tono grave y elegancia' },
  { id: 'defoko', nombre: 'Utane Uta (Defoko)', motor: 'UTAU', firma: 'Clásica de UTAU con actitud' },
  { id: 'adachi_rei', nombre: 'Adachi Rei', motor: 'UTAU', firma: 'Sintética robótica y contundente' }
] as const

export function getSynthUserTag(senderId?: string): string {
  return (senderId || '').split('@')[0] || 'productor'
}

export function pickSynthRandom<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)]!
}

export async function sendSynthReply(
  ctx: CommandContext,
  text: string,
  extraMentions: string[] = []
): Promise<void> {
  const mentions = Array.from(new Set([ctx.senderId, ...extraMentions].filter(Boolean)))
  await ctx.sock.sendMessage(
    ctx.chatId,
    {
      text,
      mentions
    },
    ctx.msg ? { quoted: ctx.msg as never } : undefined
  )
}
