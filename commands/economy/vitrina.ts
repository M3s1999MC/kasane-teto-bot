import type { proto } from '@whiskeysockets/baileys'
import { listTopAccounts } from '../../src/core/economyStore.js'
import { getChatPrefix } from '../../src/core/prefix.js'
import type { BotCommand, CommandContext } from '../../src/types/teto.js'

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
    // Ignorar fallo de reacción
  }
}

export const vitrinaCommand: BotCommand = {
  name: 'vitrina',
  aliases: ['podio', 'panaderos'],
  category: 'Economía',
  description: 'Muestra el ranking de baguettes del chat.',

  async execute({ sock, chatId, msg, chatRecord }: CommandContext) {
    const prefix = getChatPrefix(chatRecord)
    const quoteOpt = msg ? ({ quoted: msg as never } as const) : undefined
    await reactWithBaguette(sock, chatId, msg)

    const rows = await listTopAccounts(chatId, 10)
    if (rows.length === 0) {
      await sock.sendMessage(
        chatId,
        {
          text: `🥖 Todavía no hay cuentas en la vitrina de este chat. ¡Empieza con \`${prefix}desayuno\` o \`${prefix}hornear\`!`
        },
        quoteOpt
      )
      return
    }

    const mentions: string[] = []
    const lines = rows.map((acc, idx) => {
      const parts = acc.scopeKey.split('::')
      const jid = parts.slice(1).join('::')
      const tag = jid.split('@')[0] || 'usuario'
      if (jid) mentions.push(jid)
      const total = acc.balance + acc.bank
      const medal =
        idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `*${idx + 1}.*`
      return `${medal} @${tag} — **${total}** baguettes (${acc.balance} en mano / ${acc.bank} caja)`
    })

    await sock.sendMessage(
      chatId,
      {
        text: `🥖 **Vitrina de Baguettes del chat:**\n\n${lines.join('\n')}`,
        mentions
      },
      quoteOpt
    )
  }
}
