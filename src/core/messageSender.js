import fs from 'node:fs'

export async function sendText(sock, jid, text, quoted = null) {
  return sock.sendMessage(jid, { text }, quoted ? { quoted } : undefined)
}

export async function sendSticker(sock, jid, stickerInput, quoted = null) {
  const stickerBuffer = Buffer.isBuffer(stickerInput)
    ? stickerInput
    : fs.readFileSync(stickerInput)

  return sock.sendMessage(
    jid,
    { sticker: stickerBuffer },
    quoted ? { quoted } : undefined
  )
}

export async function sendVoiceNote(sock, jid, audioInput, ptt = true, quoted = null) {
  const audioBuffer = Buffer.isBuffer(audioInput)
    ? audioInput
    : fs.readFileSync(audioInput)

  return sock.sendMessage(
    jid,
    {
      audio: audioBuffer,
      mimetype: 'audio/ogg; codecs=opus',
      ptt
    },
    quoted ? { quoted } : undefined
  )
}

export async function sendStickerWithAudio(sock, jid, { sticker, audio, ptt = true, caption = '' }, quoted = null) {
  if (caption) {
    await sendText(sock, jid, caption, quoted)
  }
  if (sticker) {
    await sendSticker(sock, jid, sticker, quoted)
  }
  if (audio) {
    await sendVoiceNote(sock, jid, audio, ptt, quoted)
  }
}
