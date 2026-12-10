import fs from 'node:fs'
import path from 'node:path'
import { getDbInfo } from '../../database/tetoDb.js'
import { getChatPrefix } from '../../src/core/prefix.js'
import type { BotCommand, CommandContext } from '../../src/types/teto.js'

function formatUptime(seconds: number): string {
  const sec = Math.max(0, Math.floor(seconds))
  const days = Math.floor(sec / 86_400)
  const hours = Math.floor((sec % 86_400) / 3_600)
  const minutes = Math.floor((sec % 3_600) / 60)
  const remSec = sec % 60

  const parts: string[] = []
  if (days > 0) parts.push(`${days}d`)
  if (hours > 0) parts.push(`${hours}h`)
  if (minutes > 0) parts.push(`${minutes}m`)
  parts.push(`${remSec}s`)
  return parts.join(' ')
}

function getAppVersion(): string {
  try {
    const pkgPath = path.join(process.cwd(), 'package.json')
    if (fs.existsSync(pkgPath)) {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')) as { version?: string }
      if (pkg?.version) return String(pkg.version)
    }
  } catch {}
  return '0.1.0'
}

export const latidoCommand: BotCommand = {
  name: 'latido',
  aliases: ['ritmo', 'senal', 'señal'],
  category: 'Sistema, prefijo y control',
  description: 'Confirma que Kasane Teto sigue activa y muestra latencia, actividad y estado.',

  async execute({ sock, chatId, senderId, msg, chatRecord }: CommandContext) {
    const startedAt = Date.now()
    const prefix = getChatPrefix(chatRecord)
    const userTag = (senderId || '').split('@')[0]
    const dbInfo = getDbInfo()
    const version = getAppVersion()
    const uptime = formatUptime(process.uptime())

    const sent = await sock.sendMessage(
      chatId,
      {
        text: `🌀 *¡*thump-thump*! Sigo aquí, @${userTag}...* Calculando mi pulso antes de que se enfríe el pan.`,
        mentions: senderId ? [senderId] : []
      },
      msg ? { quoted: msg as never } : undefined
    )

    const latencyMs = Math.max(1, Date.now() - startedAt)
    const finalText = [
      '🌀 *PULSO DE KASANE TETO*',
      `• *Estado:* Activa y vigilando el pan (v${version})`,
      `• *Latido:* \`${latencyMs} ms\` · *Activa:* \`${uptime}\``,
      `• *Prefijo:* \`${prefix}\` · *BD:* \`${dbInfo.driver}\``,
      `🥖 ¡No me despiertes solo para comprobar si respiro, @${userTag}!`
    ].join('\n')

    const msgKey = (sent as { key?: unknown } | undefined)?.key
    if (msgKey) {
      await sock.sendMessage(chatId, {
        text: finalText,
        edit: msgKey as never,
        mentions: senderId ? [senderId] : []
      })
    } else {
      await sock.sendMessage(
        chatId,
        {
          text: finalText,
          mentions: senderId ? [senderId] : []
        },
        msg ? { quoted: msg as never } : undefined
      )
    }
  }
}
