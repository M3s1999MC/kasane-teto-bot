import type { BotCommand } from '../../src/types/teto.js'
import {
  GACHA_POOL,
  getGachaUserTag,
  getUserGachaState,
  sendGachaMessage
} from '../../src/utils/tetoGacha.js'

function resolveTargetJid(ctx: Parameters<BotCommand['execute']>[0]): string {
  const m = ctx.msg.message
  const contextInfo =
    m?.extendedTextMessage?.contextInfo ||
    m?.imageMessage?.contextInfo ||
    m?.videoMessage?.contextInfo

  const mentioned = contextInfo?.mentionedJid?.[0]
  if (mentioned) return mentioned

  if (contextInfo?.participant) return contextInfo.participant

  const tokens = (ctx.rawArgs || '').trim().split(/\s+/)
  for (const token of tokens) {
    const digits = token.replace(/\D/g, '')
    if (digits.length >= 7) return `${digits}@s.whatsapp.net`
  }

  return ''
}

export const regalarCartaCommand: BotCommand = {
  name: 'regalar_carta',
  aliases: ['ceder_pieza', 'dar_gacha', 'transferir_carta'],
  category: 'Gacha',
  description: 'Regala una pieza de tu colección a otro usuario citado o mencionado.',

  async execute(ctx) {
    const actorTag = getGachaUserTag(ctx.senderId)
    const targetJid = resolveTargetJid(ctx)

    if (!targetJid) {
      await sendGachaMessage(
        ctx,
        `🥖 Menciona o responde a alguien para regalarle una pieza, @${actorTag}.`
      )
      return
    }

    const senderGacha = getUserGachaState(ctx)
    const ownedIds = Object.entries(senderGacha.coleccion)
      .filter(([, count]) => count > 0)
      .map(([id]) => id)

    const requestedId = (ctx.rawArgs || '')
      .trim()
      .split(/\s+/)
      .find(part => ownedIds.includes(part.toLowerCase()))

    const chosenId = requestedId?.toLowerCase() || ownedIds[0]
    if (!chosenId) {
      await sendGachaMessage(
        ctx,
        `🥖 No tienes piezas disponibles para regalar, @${actorTag}.`
      )
      return
    }

    const item = GACHA_POOL.find(entry => entry.id === chosenId)
    senderGacha.coleccion[chosenId] = Math.max(0, (senderGacha.coleccion[chosenId] || 1) - 1)

    const usersMap = (ctx.store as unknown as { users?: Record<string, Record<string, unknown>> })
      ?.users
    if (usersMap) {
      if (!usersMap[targetJid]) usersMap[targetJid] = {}
      const targetUserObj = usersMap[targetJid]!
      if (!targetUserObj.gacha || typeof targetUserObj.gacha !== 'object') {
        targetUserObj.gacha = { tiradas: 0, coleccion: {} }
      }
      const targetGacha = targetUserObj.gacha as { tiradas: number; coleccion: Record<string, number> }
      targetGacha.coleccion[chosenId] = (targetGacha.coleccion[chosenId] || 0) + 1
    }

    const targetTag = getGachaUserTag(targetJid)
    await sendGachaMessage(
      ctx,
      `🎁 *REGALO GACHA:* @${actorTag} le regaló *${item?.nombre || chosenId}* a @${targetTag}. ¡Hmph, qué generosidad!`,
      [targetJid]
    )
  }
}
