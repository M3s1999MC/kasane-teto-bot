import { GoogleGenAI } from '@google/genai'

try {
  process.loadEnvFile('.env')
} catch {
  // Usa variables de entorno si ya están definidas
}

const apiKey = (process.env.GEMINI_API_KEY || '').trim()
const model = (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim()

if (!apiKey || apiKey === 'pega_aqui_tu_api_key_real') {
  console.error('❌ Falta GEMINI_API_KEY en .env o en las variables de entorno.')
  process.exit(1)
}

const ai = new GoogleGenAI({ apiKey })

try {
  const res = await ai.models.generateContent({
    model,
    contents: 'Responde en una frase corta con actitud tsundere de Kasane Teto diciendo que la API funciona.'
  })
  console.log('✅ Conexión con Gemini OK usando modelo:', model)
  console.log('🥖 Respuesta de prueba:', res.text)
} catch (err) {
  console.error('❌ Error al consultar Gemini:', err?.message || err)
  process.exit(1)
}
