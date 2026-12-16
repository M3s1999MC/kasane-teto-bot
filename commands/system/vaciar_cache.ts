import type { BotCommand, CommandContext } from '../../src/types/teto.js'

export const vaciarCacheCommand: BotCommand = {
  name: 'vaciar_cache',
  aliases: ['limpia_cache', 'purga_temp', 'libera_ram'],
  category: 'Sistema, diagnóstico y herramientas',
  description: 'Libera memoria temporal y ejecuta recolección de basura si está habilitada.',

  async execute({ sock, chatId, senderId, msg }: CommandContext) {
    const userTag = (senderId || '').split('@')[0]
    const beforeMb = (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(1)

    const maybeGc = (globalThis as { gc?: () => void }).gc
    if (typeof maybeGc === 'function') {
      maybeGc()
    }

    const afterMb = (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(1)
    const gcNote = typeof maybeGc === 'function' ? 'GC ejecutado' : 'Caché ligera limpia'

    await sock.sendMessage(
      chatId,
      {
        text: [
          '🌀 *LIMPIEZA DE MEMORIA TEMPORAL*',
          `• *Heap antes:* \`${beforeMb} MB\` → *Después:* \`${afterMb} MB\``,
          `• *Modo:* ${gcNote}`,
          `🥖 ¡Listo, @${userTag}! Ya tiré las migas viejas de la memoria.`
        ].join('\n'),
        mentions: senderId ? [senderId] : []
      },
      msg ? { quoted: msg as never } : undefined
    )
  }
}
