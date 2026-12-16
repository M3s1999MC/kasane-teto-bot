import type { BotCommand, CommandContext } from '../../src/types/teto.js'

export const apagadoSuaveCommand: BotCommand = {
  name: 'apagado_suave',
  aliases: ['cierra_unidad', 'reposo_bot', 'apagar_teto'],
  category: 'Sistema, diagnóstico y herramientas',
  description: 'Cierra la sesión y detiene el proceso de la unidad ordenadamente.',

  async execute({ sock, chatId, senderId, msg }: CommandContext) {
    const userTag = (senderId || '').split('@')[0]

    await sock.sendMessage(
      chatId,
      {
        text: `🌀 *¡Hmph! Cerrando la panadería por ahora, @${userTag}...* Me voy a descansar antes de que vuelvas a pedir cosas raras. 🥖`,
        mentions: senderId ? [senderId] : []
      },
      msg ? { quoted: msg as never } : undefined
    )

    setTimeout(() => {
      process.exit(0)
    }, 1200)
  }
}
