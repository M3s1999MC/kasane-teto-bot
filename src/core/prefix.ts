import type { ChatRecord } from '../types/teto.js'

export const DEFAULT_PREFIX = '#'

export function getChatPrefix(chatRecord?: Pick<ChatRecord, 'prefix'> | null): string {
  const candidate = typeof chatRecord?.prefix === 'string' ? chatRecord.prefix.trim() : ''
  return candidate || DEFAULT_PREFIX
}
