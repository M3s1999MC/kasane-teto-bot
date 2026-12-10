import { getChatPrefix } from '../../src/core/prefix.js'
import type { BotCommand, CommandContext } from '../../src/types/teto.js'

function countMemories(
  userRecord: CommandContext['userRecord'],
  chatRecord: CommandContext['chatRecord'],
  store: CommandContext['store']
): number {
  const rec = userRecord as unknown as Record<string, unknown> | undefined
  const chatRec = chatRecord as unknown as Record<string, unknown> | undefined
  const storeRec = store as unknown as Record<string, unknown> | undefined

  const candidates = [
    rec?.memories,
    rec?.notes,
    rec?.facts,
    chatRec?.memories,
    storeRec?.memories
  ]

  for (const item of candidates) {
    if (Array.isArray(item)) return item.length
    if (item && typeof item === 'object') return Object.keys(item).length
  }

  return 0
}

export const pulsoCommand: BotCommand = {
  name: 'pulso',
  aliases: ['vibra', 'estado'],
  category: 'Sistema, prefijo y control',
  description: 'Muestra humor, afinidad, prefijo y memoria registrada de Kasane Teto.',

  async execute({ sock, chatId, senderId, msg, chatRecord, userRecord, store }: CommandContext) {
    const prefix = getChatPrefix(chatRecord)
    const userTag = (senderId || '').split('@')[0] || 'usuario'
    const mood = chatRecord?.mood || 'tsundere_animada'
    const affection = userRecord?.affection ?? 10
    const muted = Boolean(chatRecord?.muted)
    const memoryCount = countMemories(userRecord, chatRecord, store)

    const text = [
      '🌀 *VIBRA & PULSO DE TETO*',
      `• *Usuario:* @${userTag} · *Afinidad:* \`${affection}\``,
      `• *Humor:* \`${mood}\` · *IA/Chat:* ${muted ? 'Silenciada' : 'Atenta'}`,
      `• *Prefijo:* \`${prefix}\` · *Recuerdos:* \`${memoryCount}\``,
      `🥖 ¡No creas que llevo la cuenta porque me importes... bueno, tal vez un poquito!`
    ].join('\n')

    await sock.sendMessage(
      chatId,
      {
        text,
        mentions: senderId ? [senderId] : []
      },
      msg ? { quoted: msg as never } : undefined
    )
  }
}
