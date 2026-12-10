import 'dotenv/config'
import fs from 'node:fs'
import path from 'node:path'
import { getDbInfo, loadDb } from '../database/tetoDb.js'

async function runCheck(): Promise<void> {
  const dbInfo = getDbInfo()
  const hasGeminiKey = Boolean(
    (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim()
  )
  const model = (process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim()

  const menuImgPaths = [
    path.resolve(process.cwd(), 'media', 'images', 'teto_repertorio.png'),
    path.resolve(process.cwd(), 'media', 'teto_repertorio.png')
  ]
  const menuImgFound = menuImgPaths.find(p => fs.existsSync(p)) || null

  console.log('=== CHECK DE KASANE TETO BOT ===')
  console.log(`Gemini API Key : ${hasGeminiKey ? 'Configurada' : 'Faltante'}`)
  console.log(`Modelo Gemini  : ${model}`)
  console.log(`Driver de BD   : ${dbInfo.driver} (${dbInfo.target})`)
  console.log(`Imagen menú    : ${menuImgFound || 'No encontrada (usará texto)'}`)

  const db = await loadDb()
  const chatCount = Object.keys(db.chats).length
  const userCount = Object.keys(db.users).length
  console.log(`Estado cargado : ${chatCount} chats · ${userCount} usuarios`)
}

runCheck().catch(err => {
  console.error('Error en check:', (err as Error)?.message || err)
  process.exit(1)
})
