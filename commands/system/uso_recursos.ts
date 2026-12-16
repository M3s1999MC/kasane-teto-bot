import os from 'node:os'
import { getDbInfo } from '../../database/tetoDb.js'
import type { BotCommand, CommandContext } from '../../src/types/teto.js'

function toMb(bytes: number): string {
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

export const usoRecursosCommand: BotCommand = {
  name: 'uso_recursos',
  aliases: ['carga_bot', 'consumo_sistema', 'ram_bot'],
  category: 'Sistema, diagnóstico y herramientas',
  description: 'Muestra el consumo de memoria RAM, carga de CPU y entorno del proceso.',

  async execute({ sock, chatId, senderId, msg }: CommandContext) {
    const userTag = (senderId || '').split('@')[0]
    const mem = process.memoryUsage()
    const totalMem = os.totalmem()
    const freeMem = os.freemem()
    const usedSysMem = totalMem - freeMem
    const loadAvg = os.loadavg()[0]?.toFixed(2) ?? '0.00'
    const dbInfo = getDbInfo()

    const text = [
      '🌀 *CONSUMO DE RECURSOS · TETO*',
      `• *Proceso (RSS):* \`${toMb(mem.rss)}\` · *Heap:* \`${toMb(mem.heapUsed)} / ${toMb(mem.heapTotal)}\``,
      `• *RAM Sistema:* \`${toMb(usedSysMem)} / ${toMb(totalMem)}\``,
      `• *CPU Load (1m):* \`${loadAvg}\` · *Node:* \`${process.version}\``,
      `• *Motor BD:* \`${dbInfo.driver}\``,
      `🥖 ¡No me hagas cargar demasiadas baguettes a la vez, @${userTag}!`
    ].join('\n')

    await sock.sendMessage(
      chatId,
      { text, mentions: senderId ? [senderId] : [] },
      msg ? { quoted: msg as never } : undefined
    )
  }
}
