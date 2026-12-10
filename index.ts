function isReplyToBot(msg: proto.IWebMessageInfo, botJid?: string, botLid?: string): boolean {
  const contextInfo =
    msg.message?.extendedTextMessage?.contextInfo ||
    msg.message?.imageMessage?.contextInfo ||
    msg.message?.videoMessage?.contextInfo

  const participant = contextInfo?.participant
  if (!participant) return false

  return Boolean(
    (botJid && participant === botJid) ||
      (botLid && participant === botLid)
  )
}

function isBotMentionedOrNamed(
  msg: proto.IWebMessageInfo,
  text: string,
  botJid?: string,
  botLid?: string
): boolean {
  const mentioned =
    msg.message?.extendedTextMessage?.contextInfo?.mentionedJid || []

  if (
    (botJid && mentioned.includes(botJid)) ||
    (botLid && mentioned.includes(botLid))
  ) {
    return true
  }

  return /\b(teto|kasane\s*teto)\b/i.test(text)
}

function shouldTriggerAiChat(
  msg: proto.IWebMessageInfo,
  chatId: string,
  text: string,
  sock: WASocket
): boolean {
  const isGroup = chatId.endsWith('@g.us')
  const botJid = sock.user?.id ? sock.user.id.replace(/:\d+@/, '@') : undefined
  const botLid = sock.user?.lid ? sock.user.lid.replace(/:\d+@/, '@') : undefined

  if (isReplyToBot(msg, botJid, botLid)) return true
  if (isBotMentionedOrNamed(msg, text, botJid, botLid)) return true

  // En chats privados responde directo; en grupos exige llamar a Teto o responderle
  if (!isGroup) return true

  return false
}
