import type { CommandContext } from '../types/teto.ts'
import { COOKIE_RUN_POOL } from './cookieRunPool.ts'

export type GachaRarity = 'Común' | 'Raro' | 'Épico' | 'Legendario'
export type GachaOrigin = 'Panadería' | 'UTAU' | 'VOCALOID' | 'Híbrido' | 'Cookie Run'

export interface GachaItem {
  id: string
  nombre: string
  rareza: GachaRarity
  origen: GachaOrigin
  valorBaguettes: number
  imagen?: string
}

export interface UserGachaData {
  tiradas: number
  coleccion: Record<string, number>
  ultimaTiradaAt?: string
}

const BASE_GACHA_POOL: readonly GachaItem[] = [
  // Común
  {
    id: 'barra_cookie',
    nombre: 'Baguette Cookie',
    rareza: 'Común',
    origen: 'Panadería',
    valorBaguettes: 15,
    imagen: 'https://i.pinimg.com/736x/82/f5/09/82f5099831a3029e6a1f4fb217943b5a.jpg'
  },
  {
    id: 'bollo_manteca',
    nombre: 'Bollo de Mantequilla Tibia',
    rareza: 'Común',
    origen: 'Panadería',
    valorBaguettes: 18,
    imagen: 'https://i.pinimg.com/736x/11/50/0e/11500e5e9a1b23e08835bac8e31fd8a3.jpg'
  },
  {
    id: 'rebel_cookie',
    nombre: 'Galleta de Chispas Rebeldes',
    rareza: 'Común',
    origen: 'Panadería',
    valorBaguettes: 20,
    imagen: 'https://i.pinimg.com/1200x/fa/b9/a2/fab9a25bf83e9393bccc48206e6e8f37.jpg'
  },

  // Raro
  {
    id: 'brioche_rulos',
    nombre: 'Brioche con Rulos de Teto',
    rareza: 'Raro',
    origen: 'Híbrido',
    valorBaguettes: 45,
    imagen: 'https://i.pinimg.com/736x/32/ea/97/32ea9776137ce9386f6d78ed05b558e9.jpg'
  },
  {
    id: 'croissant_hoja',
    nombre: 'Croissant de 27 Capas',
    rareza: 'Raro',
    origen: 'Panadería',
    valorBaguettes: 50
    // Reemplaza por un link directo i.pinimg.com cuando lo tengas
  },
  {
    id: 'focaccia_romero',
    nombre: 'Focaccia de Romero y Brasa',
    rareza: 'Raro',
    origen: 'Panadería',
    valorBaguettes: 55,
    imagen: 'https://i.pinimg.com/736x/67/11/f8/6711f8078beb16f7f5b562ba2683e986.jpg'
  },
  {
    id: 'teto_utau_vcv',
    nombre: 'Kasane Teto · UTAU VCV',
    rareza: 'Raro',
    origen: 'UTAU',
    valorBaguettes: 55,
    imagen: 'https://i.pinimg.com/736x/cb/af/ec/cbafecf35c1a48363b43e4c4211527bd.jpg'
  },
  {
    id: 'defoko_utau',
    nombre: 'Utane Uta (Defoko) · UTAU',
    rareza: 'Raro',
    origen: 'UTAU',
    valorBaguettes: 50,
    imagen: 'https://i.pinimg.com/736x/7e/1c/74/7e1c74aff3031eac60b56547a5fd171b.jpg'
  },

  // Épico
  {
    id: 'teto_tsundere',
    nombre: 'Teto Modo "¡Hmph!" (Ed. Limitada)',
    rareza: 'Épico',
    origen: 'Híbrido',
    valorBaguettes: 120,
    imagen: 'https://i.pinimg.com/736x/0a/9a/bc/0a9abc63e1216cf9ffd9b3da46f1a4a0.jpg'
  },
  {
    id: 'horno_espiral',
    nombre: 'Horno Espiral de Alta Presión',
    rareza: 'Épico',
    origen: 'Panadería',
    valorBaguettes: 135,
    imagen: 'https://i.pinimg.com/736x/2f/2b/13/2f2b130470b354a898c6099a86605063.jpg'
  },
  {
    id: 'miku_escenario',
    nombre: 'Hatsune Miku · Escenario Digital',
    rareza: 'Épico',
    origen: 'VOCALOID',
    valorBaguettes: 130,
    imagen: 'https://i.pinimg.com/736x/61/cf/10/61cf10c859b367869357e88a52d0c555.jpg'
  },
  {
    id: 'rin_len_duo',
    nombre: 'Kagamine Rin & Len · Dúo',
    rareza: 'Épico',
    origen: 'VOCALOID',
    valorBaguettes: 135,
    imagen: 'https://i.pinimg.com/736x/ba/ec/7a/baec7a5e4755e78590fa5a59d3f98984.jpg'
  },
  {
    id: 'luka_armonia',
    nombre: 'Megurine Luka · Armonía',
    rareza: 'Épico',
    origen: 'VOCALOID',
    valorBaguettes: 130,
    imagen: 'https://i.pinimg.com/1200x/ac/7d/af/ac7dafa206fcbf26c62f450e23aa7237.jpg'
  },
  {
    id: 'adachi_rei_synth',
    nombre: 'Adachi Rei · Unidad Sintética',
    rareza: 'Épico',
    origen: 'UTAU',
    valorBaguettes: 140,
    imagen: 'https://i.pinimg.com/736x/45/03/2d/45032dc540f58af777748437da90344b.jpg'
  },

  // Legendario
  {
    id: 'baguette_real',
    nombre: 'Baguette Imperial de Trigo Ancestral',
    rareza: 'Legendario',
    origen: 'Panadería',
    valorBaguettes: 300,
    imagen: 'https://i.pinimg.com/736x/a5/0e/a7/a50ea72ef042d9808a443ca957f9191a.jpg'
  },
  {
    id: 'teto_diva_55',
    nombre: 'Kasane Teto · 55 Baguettes Supremas',
    rareza: 'Legendario',
    origen: 'Híbrido',
    valorBaguettes: 350,
    imagen: 'https://i.pinimg.com/736x/d7/cb/d6/d7cbd6e4da6f09f597138baaba27e0ef.jpg'
  },
  {
    id: 'encore_vocal_utau',
    nombre: 'Encore Conjunto · UTAU & VOCALOID',
    rareza: 'Legendario',
    origen: 'Híbrido',
    valorBaguettes: 380,
    imagen: 'https://i.pinimg.com/1200x/3a/cd/3c/3acd3c934e48bd08dfc339b8c4c5b496.jpg'
  }
] as const

export const GACHA_POOL: readonly GachaItem[] = [
  ...BASE_GACHA_POOL,
  ...COOKIE_RUN_POOL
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

async function fetchImageBuffer(url?: string): Promise<Buffer | null> {
  const clean = (url || '').trim()
  if (!clean) return null

  try {
    const parsed = new URL(clean)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null

    const res = await fetch(parsed.toString(), {
      headers: {
        'User-Agent': 'Mozilla/5.0',
        Referer: 'https://www.pinterest.com/'
      },
      signal: AbortSignal.timeout(10_000)
    })
    if (!res.ok) return null

    const contentType = (res.headers.get('content-type') || '').toLowerCase()
    if (!contentType.startsWith('image/')) return null

    const buf = Buffer.from(await res.arrayBuffer())
    return buf.byteLength > 0 ? buf : null
  } catch {
    return null
  }
}

export async function sendGachaMessage(
  ctx: CommandContext,
  text: string,
  extraMentions: string[] = [],
  item?: GachaItem
): Promise<void> {
  const mentions = Array.from(new Set([ctx.senderId, ...extraMentions].filter(Boolean)))
  const quoteOpt = ctx.msg ? { quoted: ctx.msg as never } : undefined
  const imageBuffer = await fetchImageBuffer(item?.imagen)

  if (imageBuffer) {
    await ctx.sock.sendMessage(
      ctx.chatId,
      {
        image: imageBuffer,
        caption: text,
        mentions
      } as never,
      quoteOpt
    )
    return
  }

  await ctx.sock.sendMessage(
    ctx.chatId,
    {
      text,
      mentions
    },
    quoteOpt
  )
}
