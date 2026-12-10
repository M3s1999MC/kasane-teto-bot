import { getChatPrefix } from '../../src/core/prefix.js'
import type { BotCommand, CommandContext } from '../../src/types/teto.js'

const DEFAULT_PREFIX = '#'
const RESET_WORDS = new Set(['reset', 'default', 'reiniciar', 'restaurar', 'defecto'])

function setChatPrefixValue(chatRecord: CommandContext['chatRecord'], nextPrefix: string): void {
  const rec = chatRecord as unknown as Record<string, unknown> | undefined
  if (!rec) return
  rec.prefix = nextPrefix
}

export const llaveCommand: BotCommand = {
  name: 'llave',
  aliases: ['signo', 'prefijo'],
  category: 'Sistema, prefijo y control',
  description: 'Muestra, cambia o reinicia el prefijo de comandos en el chat actual.',

  async execute({ sock, chatId, senderId, msg, rawArgs, chatRecord }: CommandContext) {
    const currentPrefix = getChatPrefix(chatRecord)
    const userTag = (senderId || '').split('@')[0] || 'usuario'
    const arg = (rawArgs || '').trim()
    const mentions = senderId ? [senderId] : []

    if (!arg) {
      const text = [
        '🌀 *LLAVE DE PREFIJO*',
        `• *Actual:* \`${currentPrefix}\` en este chat`,
        `• *Cambiar:* \`${currentPrefix}llave !\` (1 a 3 símbolos, sin espacios)`,
        `• *Reiniciar:* \`${currentPrefix}llave reset\``,
        `🥖 ¡No me pierdas la llave del pan, @${userTag}!`
      ].join('\n')

      await sock.sendMessage(chatId, { text, mentions }, msg ? { quoted: msg as never } : undefined)
      return
    }

    const normalizedArg = arg.toLowerCase()
    if (RESET_WORDS.has(normalizedArg) || arg === DEFAULT_PREFIX) {
      setChatPrefixValue(chatRecord, DEFAULT_PREFIX)
      const text = [
        '🌀 *LLAVE REINICIADA*',
        `• *Nuevo prefijo:* \`${DEFAULT_PREFIX}\``,
        `🥖 Listo, @${userTag}: volvimos al \`${DEFAULT_PREFIX}\` clásico.`
      ].join('\n')

      await sock.sendMessage(chatId, { text, mentions }, msg ? { quoted: msg as never } : undefined)
      return
    }

    // Evita espacios, saltos de línea o prefijos demasiado largos o puramente alfanuméricos.
    const isValidSymbolPrefix =
      arg.length >= 1 &&
      arg.length <= 3 &&
      !/\s/.test(arg) &&
      !/^[a-z0-9]+$/i.test(arg)

    if (!isValidSymbolPrefix) {
      const text = [
        `¡Hmph! *"${arg}"* no sirve como prefijo, @${userTag}.`,
        `Usa de **1 a 3 símbolos** sin espacios (ej. \`!\`, \`$\`, \`.\`, \`?\`) o escribe \`${currentPrefix}llave reset\`.`
      ].join('\n')

      await sock.sendMessage(chatId, { text, mentions }, msg ? { quoted: msg as never } : undefined)
      return
    }

    setChatPrefixValue(chatRecord, arg)
    const text = [
      '🌀 *LLAVE ACTUALIZADA*',
      `• *Antes:* \`${currentPrefix}\` → *Ahora:* \`${arg}\``,
      `🥖 A partir de ahora los comandos aquí usan \`${arg}\` (ejemplo: \`${arg}menu\`), @${userTag}.`
    ].join('\n')

    await sock.sendMessage(chatId, { text, mentions }, msg ? { quoted: msg as never } : undefined)
  }
}
