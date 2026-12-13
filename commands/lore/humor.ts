import type { proto } from '@whiskeysockets/baileys'
import { getLoreState, normalizeMood, saveLoreState } from '../../src/core/loreStore.js'
import type { MoodKey } from '../../src/core/loreStore.js'
import { getChatPrefix } from '../../src/core/prefix.js'
import type { BotCommand, CommandContext } from '../../src/types/teto.js'

const MOOD_COPY: Record<MoodKey, { label: string; line: string }> = {
  tsundere: {
    label: 'Tsundere de guardia',
    line: '¡No es que me alegre verte por aquí! Solo... pasaba a revisar que nadie haga tonterías.'
  },
  hambrienta: {
    label: 'Hambrienta de baguette',
    line: 'Tengo el radar encendido buscando pan francés recién horneado. ¿Trajiste algo o vienes con las manos vacías?'
  },
  dramatica: {
    label: 'Modo teatro trágico',
    line: 'Hoy todo pesa el doble, el viento sopla en mi contra y la corteza del pan parece un suspiro del destino.'
  },
  tranquila: {
    label: 'Calma sospechosa',
    line: 'Estoy tranquila... demasiado tranquila. No lo arruines con ruido innecesario.'
  },
  energetica: {
    label: 'Cargada a tope',
    line: '¡Tengo energía como para correr diez vueltas y discutir de pan durante tres horas seguidas!'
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
      react: { text: '🥖', key }
    } as never)
  } catch {
    // Ignorar si no se puede reaccionar
  }
}

export const humorCommand: BotCommand = {
  name: 'humor',
  aliases: ['animo', 'genio'],
  category: 'Teto, lore y baguette',
  description: 'Muestra o ajusta el estado emocional actual de Kasane Teto.',

  async execute({ sock, chatId, senderId, msg, rawArgs, chatRecord }: CommandContext) {
    const prefix = getChatPrefix(chatRecord)
    const userTag = (senderId || '').split('@')[0] || 'usuario'
    const mentions = senderId ? [senderId] : []
    const quoteOpt = msg ? ({ quoted: msg as never } as const) : undefined

    await reactWithBaguette(sock, chatId, msg)

    const requested = (rawArgs || '').trim()
    if (!requested) {
      const state = await getLoreState(chatId, senderId || 'anon')
      const info = MOOD_COPY[state.mood]
      await sock.sendMessage(
        chatId,
        {
          text: `🥖 **Humor de Teto (${info.label}):**\n"${info.line}"\n\nPuedes cambiarlo con \`${prefix}humor <tsundere | hambrienta | dramatica | tranquila | energetica>\`, @${userTag}.`,
          mentions
        },
        quoteOpt
      )
      return
    }

    const parsedMood = normalizeMood(requested)
    if (!parsedMood) {
      await sock.sendMessage(
        chatId,
        {
          text: `🌀 Ese estado "${requested}" no me convence, @${userTag}. Prueba con \`tsundere\`, \`hambrienta\`, \`dramatica\`, \`tranquila\` o \`energetica\`.`,
          mentions
        },
        quoteOpt
      )
      return
    }

    const updated = await saveLoreState(chatId, senderId || 'anon', {
      mood: parsedMood
    })
    const info = MOOD_COPY[updated.mood]

    await sock.sendMessage(
      chatId,
      {
        text: `🥖 ¡Hmph! Estado ajustado a **${info.label}**, @${userTag}.\n"${info.line}"`,
        mentions
      },
      quoteOpt
    )
  }
}
