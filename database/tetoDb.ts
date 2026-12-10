export function appendChatHistory(
  chatRecord: ChatRecord,
  role: HistoryEntry['role'],
  text: string,
  limit = 12
): void {
  const cleanText = String(text || '').trim()
  if (!cleanText) return
  const normalizedRole: HistoryEntry['role'] = role === 'teto' ? 'teto' : 'user'
  const current: HistoryEntry[] = Array.isArray(chatRecord.history)
    ? chatRecord.history
    : []

  const nextHistory: HistoryEntry[] = [
    ...current,
    {
      role: normalizedRole,
      text: cleanText,
      ts: Date.now()
    }
  ].slice(-limit)

  chatRecord.history = nextHistory
}
