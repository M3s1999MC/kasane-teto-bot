import type { CommandContext } from '../types/teto.js'

export type GachaRarity = 'Común' | 'Raro' | 'Épico' | 'Legendario'
export type GachaOrigin = 'Panadería' | 'UTAU' | 'VOCALOID' | 'Híbrido'

export interface GachaItem {
  id: string
  nombre: string
  rareza: GachaRarity
  origen: GachaOrigin
  valorBaguettes: number
}

export interface UserGachaData {
  tiradas: number
  coleccion: Record<string, number>
  ultimaTiradaAt?: string
}

export const GACHA_POOL: readonly GachaItem[] = [
  // Común
  {
    id: 'barra_clasica',
    nombre: 'Baguette Clásica Dorada',
    rareza: 'Común',
    origen: 'Panadería',
    valorBaguettes: 15
  },
  {
    id: 'bollo_manteca',
    nombre: 'Bollo de Mantequilla Tibia',
    rareza: 'Común',
    origen: 'Panadería',
    valorBaguettes: 18
  },
  {
    id: 'galleta_chispas',
    nombre: 'Galleta de Chispas Rebeldes',
    rareza: 'Común',
    origen: 'Panadería',
    valorBaguettes: 20
  },
  {
    id: 'ust_basico',
    nombre: 'Plantilla .UST de Práctica',
    rareza: 'Común',
    origen: 'UTAU',
    valorBaguettes: 22
  },

  // Raro
  {
    id: 'brioche_rulos',
    nombre: 'Brioche con Rulos de Teto',
    rareza: 'Raro',
    origen: 'Híbrido',
    valorBaguettes: 45
  },
  {
    id: 'croissant_hoja',
    nombre: 'Croissant de 27 Capas',
    rareza: 'Raro',
    origen: 'Panadería',
    valorBaguettes: 50
  },
  {
    id: 'focaccia_romero',
    nombre: 'Focaccia de Romero y Brasa',
    rareza: 'Raro',
    origen: 'Panadería',
    valorBaguettes: 55
  },
  {
    id: 'teto_utau_vcv',
    nombre: 'Kasane Teto · UTAU VCV',
    rareza: 'Raro',
    origen: 'UTAU',
    valorBaguettes: 55
  },
  {
    id: 'defoko_utau',
    nombre: 'Utane Uta (Defoko) · UTAU',
    rareza: 'Raro',
    origen: 'UTAU',
    valorBaguettes: 50
  },

  // Épico
  {
    id: 'teto_tsundere',
    nombre: 'Teto Modo "¡Hmph!" (Ed. Limitada)',
    rareza: 'Épico',
    origen: 'Híbrido',
    valorBaguettes: 120
  },
  {
    id: 'horno_espiral',
    nombre: 'Horno Espiral de Alta Presión',
    rareza: 'Épico',
    origen: 'Panadería',
    valorBaguettes: 135
  },
  {
    id: 'miku_escenario',
    nombre: 'Hatsune Miku · Escenario Digital',
    rareza: 'Épico',
    origen: 'VOCALOID',
    valorBaguettes: 130
  },
  {
    id: 'rin_len_duo',
    nombre: 'Kagamine Rin & Len · Dúo',
    rareza: 'Épico',
    origen: 'VOCALOID',
    valorBaguettes: 135
  },
  {
    id: 'luka_armonia',
    nombre: 'Megurine Luka · Armonía',
    rareza: 'Épico',
    origen: 'VOCALOID',
    valorBaguettes: 130
  },
  {
    id: 'adachi_rei_synth',
    nombre: 'Adachi Rei · Unidad Sintética',
    rareza: 'Épico',
    origen: 'UTAU',
    valorBaguettes: 140
  },

  // Legendario
  {
    id: 'baguette_real',
    nombre: 'Baguette Imperial de Trigo Ancestral',
    rareza: 'Legendario',
    origen: 'Panadería',
    valorBaguettes: 300
  },
  {
    id: 'teto_diva_55',
    nombre: 'Kasane Teto · 55 Baguettes Supremas',
    rareza: 'Legendario',
    origen: 'Híbrido',
    valorBaguettes: 350
  },
  {
    id: 'encore_vocal_utau',
    nombre: 'Encore Conjunto · UTAU & VOCALOID',
    rareza: 'Legendario',
    origen: 'Híbrido',
    valorBaguettes: 380
  }
] as const

export function getGachaUserTag(senderId?: string): string {
  return (senderId || '').split('@')[0] || 'jugador'
}

export function getUserGachaState(ctx: CommandContext): UserGachaData {
  const userObj = (ctx.userRecord || {}) as unknown as Record<string, unknown>
  if (!userObj.gacha || typeof userObj.gacha !== 'object') {
    userObj.gacha = {
      tiradas: 0,
      coleccion: {}
    } satisfies UserGachaData
  }
  const data = userObj.gacha as UserGachaData
  if (!data.coleccion || typeof data.coleccion !== 'object') {
    data.coleccion = {}
  }
  if (typeof data.tiradas !== 'number') {
    data.tiradas = 0
  }
  return data
}

export function rollGachaItem(origenFilter?: GachaOrigin): GachaItem {
  const roll = Math.random() * 100
  let targetRarity: GachaRarity = 'Común'

  if (roll < 4) {
    targetRarity = 'Legendario'
  } else if (roll < 18) {
    targetRarity = 'Épico'
  } else if (roll < 48) {
    targetRarity = 'Raro'
  }

  const basePool = origenFilter
    ? GACHA_POOL.filter(item => item.origen === origenFilter)
    : GACHA_POOL
  const scopedPool = basePool.length > 0 ? basePool : GACHA_POOL

  const rarityMatches = scopedPool.filter(item => item.rareza === targetRarity)
  const pool = rarityMatches.length > 0 ? rarityMatches : scopedPool
  return pool[Math.floor(Math.random() * pool.length)]!
}

export async function sendGachaMessage(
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
