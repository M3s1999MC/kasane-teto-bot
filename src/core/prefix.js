const DEFAULT_PREFIX = '#'

export function getChatPrefix(chatRecord) {
  return chatRecord?.prefix || DEFAULT_PREFIX
}

export function validateAndSetPrefix(chatRecord, candidate) {
  const clean = (candidate || '').trim()

  if (!clean || clean.length > 3 || /\s/.test(clean)) {
    return {
      ok: false,
      message: 'El prefijo debe tener entre 1 y 3 caracteres y no llevar espacios.'
    }
  }

  if (/^[a-zA-Z0-9áéíóúÁÉÍÓÚñÑ]+$/.test(clean)) {
    return {
      ok: false,
      message: 'Usa un símbolo o signo (como #, ., /, $, ~, ?) para no chocar con palabras normales.'
    }
  }

  chatRecord.prefix = clean
  return { ok: true, prefix: clean }
}

export function parseCommand(text, prefix) {
  if (!text || !text.startsWith(prefix)) return null

  const body = text.slice(prefix.length).trim()
  if (!body) return null

  const parts = body.split(/\s+/)
  const command = parts[0].toLowerCase()
  const args = parts.slice(1)
  const rawArgs = body.slice(parts[0].length).trim()

  return { command, args, rawArgs }
}
