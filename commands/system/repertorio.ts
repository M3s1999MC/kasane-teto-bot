import { execFile } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { promisify } from 'node:util'
import type { WASocket, proto } from '@whiskeysockets/baileys'
import { getChatPrefix } from '../../src/core/prefix.js'
import type { BotCommand, CommandContext, MenuSection } from '../../src/types/teto.js'

const execFileAsync = promisify(execFile)

const MEDIA_DIR = path.resolve(process.cwd(), 'media')
const PTV_PATH = path.join(MEDIA_DIR, 'ptv_teto.mp4')
const PTV_TIKTOK_URL =
  'https://www.tiktok.com/@xevilstrafe/video/7717329255251676417?is_from_webapp=1&sender_device=pc&web_id=7693692132779492882'

const BIN_DIR = path.resolve(process.cwd(), 'bin')
const YTDLP_BIN_PATH = path.join(BIN_DIR, 'yt-dlp')
const YTDLP_RELEASE_URL =
  'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp'

const MENU_IMAGE_CANDIDATES = [
  path.join(MEDIA_DIR, 'images', 'teto_repertorio.png'),
  path.join(MEDIA_DIR, 'teto_repertorio.png')
]

const TETO_TOP = '╭── 🌀 🥖 ── ♦ ── 🥖 🌀 ──╮'
const TETO_MID = '├── 🌀 ─────────────────── 🌀 ──┤'
const TETO_BOT = '╰── 🥖 🌀 ── ♦ ── 🌀 🥖 ──╯'

let ptvDownloadPromise: Promise<boolean> | null = null

function resolveMenuImagePath(): string | null {
  for (const candidate of MENU_IMAGE_CANDIDATES) {
    if (fs.existsSync(candidate)) return candidate
  }
  return null
}

function getTetoMoodHeader(mood: string, affection: number, userTag: string): string {
  switch (mood) {
    case 'dramatica':
      return `¡Ay, qué tragedia cósmica tener que sacar esta lista para @${userTag}! ¿Acaso no ves que estoy custodiando el pan? Bueno, mira:`
    case 'cansada':
      return `*Bostezo*... ¿Otra vez tú, @${userTag}? Mis 31 años ya no dan para repetir lo mismo diez veces, pero aquí tienes lo que pediste:`
    case 'alegre':
    case 'cercana':
      return `¡Ajá! Al fin te dejas ver, @${userTag} *(afinidad: ${affection})*. No creas que te extrañé ni nada... pero ya que llegaste, revisa esto:`
    case 'sarcástica':
      return `Uy, qué originalidad, @${userTag}, pidiendo el menú. Tranquilo, no muerdo... a menos que intentes quedarte con mi baguette.`
    case 'tsundere_animada':
    default:
      return `¡Hmph! No es que esté aburrida esperándote, @${userTag}, pero ya que pediste el menú, abre bien los ojos y ni se te ocurra decirme "taladros" ni asustarme con ratas:`
  }
}

function getSystemPanel(sock: WASocket, store: CommandContext['store']): string {
  let version = '0.1.0'
  try {
    const pkgPath = path.join(process.cwd(), 'package.json')
    if (fs.existsSync(pkgPath)) {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')) as { version?: string }
      if (pkg?.version) version = String(pkg.version)
    }
  } catch {}

  const usersCount =
    store?.users && typeof store.users === 'object'
      ? Object.keys(store.users).length
      : 0
  const chatsCount =
    store?.chats && typeof store.chats === 'object'
      ? Object.keys(store.chats).length
      : 0

  const now = new Date()
  const dateStr = new Intl.DateTimeFormat('es-CO', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'America/Bogota'
  }).format(now)

  const timeStr = new Intl.DateTimeFormat('es-CO', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: 'America/Bogota'
  }).format(now)

  const sockWithSubBot = sock as WASocket & {
    isSubBot?: boolean
    user?: WASocket['user'] & { isSubBot?: boolean }
  }
  const mode =
    sockWithSubBot?.isSubBot || sockWithSubBot?.user?.isSubBot
      ? 'Sub-Teto'
      : 'Principal'

  return [
    `♦ *Unidad*   : ${mode} (v${version})`,
    `♦ *Lore*     : 31 años · broma de 2008 · twin drills`,
    `♦ *Reloj*    : ${dateStr} · ${timeStr}`,
    `♦ *Registro* : ${Number(usersCount).toLocaleString('en-US')} perfiles · ${Number(chatsCount).toLocaleString('en-US')} chats`
  ].join('\n')
}

const SECTIONS: MenuSection[] = [
  {
    id: 'sistema',
    label: 'sistema',
    aliases: ['sistema', 'prefijo', 'control', 'llave', 'pulso'],
    content: [
      '🌀 *01 · SISTEMA & PREFIJO*',
      '  🥖 #repertorio (#cartel, #indice) — Abre el menú o una sección',
      '  🥖 #llave (#signo, #prefijo) — Cambia o reinicia el prefijo',
      '  🥖 #pulso (#vibra, #estado) — Revisa humor, afinidad y memoria',
      '  🥖 #latido (#ritmo, #senal) — Confirma que sigo activa'
    ].join('\n')
  },
  {
    id: 'memoria',
    label: 'memoria',
    aliases: ['memoria', 'recuerdos', 'contexto', 'anota', 'baul'],
    content: [
      '🌀 *02 · MEMORIA & RECUERDOS*',
      '  🥖 #anota (#guarda, #graba) — Guarda un dato o preferencia',
      '  🥖 #borra (#olvida, #descarta) — Borra un recuerdo puntual',
      '  🥖 #recuerdos (#baul, #archivo) — Lista lo que tengo guardado',
      '  🥖 #limpia (#resetea, #borrahilo) — Limpia el hilo reciente'
    ].join('\n')
  },
  {
    id: 'teto',
    label: 'teto',
    aliases: ['teto', 'personalidad', 'sentimientos', 'lore', 'baguette', 'drama'],
    content: [
      '🌀 *03 · TETO, LORE & BAGUETTE*',
      '  🥖 #humor (#animo, #genio) — Mira o ajusta mi estado emocional',
      '  🥖 #afinidad (#cercania, #lazo) — Mide qué tanta confianza hay',
      '  🥖 #escena (#drama, #teatro) — Una escena dramática porque sí',
      '  🥖 #baguette (#pan, #horneado) — ¡Trae pan y compártelo!',
      '  🥖 #pedido_madrugada (#encargo_alba) — Programa pan para la primera hornada',
      '  🥖 #reparto_express (#envio_caliente) — Despacha pan recién hecho'
    ].join('\n')
  },
  {
    id: 'economia',
    label: 'economia',
    aliases: ['economia', 'economía', 'panaderia', 'panadería', 'cesta', 'boveda'],
    content: [
      '🌀 *04 · ECONOMÍA & PANADERÍA*',
      '  🥖 #cesta (#migas, #alacena) — Revisa tu saldo en mano y caja fuerte',
      '  🥖 #desayuno (#racion, #reparto) — Reclama tu ración diaria cada 24 h',
      '  🥖 #hornear (#amasar, #encargo) — Trabaja en la panadería por baguettes',
      '  🥖 #convida (#invita, #comparte) — Comparte baguettes con otro usuario',
      '  🥖 #boveda (#caja, #guardar) — Mete baguettes en la caja fuerte',
      '  🥖 #retirapan (#sacar, #retira) — Saca baguettes de la caja fuerte',
      '  🥖 #vitrina (#podio, #panaderos) — Ranking de baguettes del chat'
    ].join('\n')
  },
  {
    id: 'gacha',
    label: 'gacha',
    aliases: ['gacha', 'tirada', 'coleccion', 'colección', 'cartas', 'banner'],
    content: [
      '🌀 *05 · GACHA (PANADERÍA, VOCALOID & UTAU)*',
      '  🥖 #tirada (#gacha, #girar_gacha, #roll_teto) — Tirada simple (admite filtro)',
      '  🥖 #tirada_multi (#multi_gacha, #gacha5, #tirada5) — 5 tiradas en un mensaje',
      '  🥖 #coleccion (#mi_gacha, #album_teto, #inventario_gacha) — Revisa o filtra piezas',
      '  🥖 #vitrina_gacha (#probabilidades_gacha, #rates_gacha, #banner_teto) — Rates y pool',
      '  🥖 #regalar_carta (#ceder_pieza, #dar_gacha, #transferir_carta) — Regala una pieza',
      '  🥖 #estadisticas_gacha (#stats_gacha, #valor_coleccion, #resumen_gacha) — Stats y valor'
    ].join('\n')
  },
  {
    id: 'vocalsynth',
    label: 'vocalsynth',
    aliases: ['vocalsynth', 'vocaloid', 'utau', 'afinacion', 'banco_voz', 'dueto'],
    content: [
      '🌀 *06 · VOCALOID & UTAU*',
      '  🥖 #afinacion_utau (#pitch_utau, #afinar_voz, #tono_utau) — Afinación y pitch UTAU',
      '  🥖 #banco_voz (#voicebank, #vb_utau, #voz_banco) — Selecciona o revisa voicebanks',
      '  🥖 #dueto_vocaloid (#dueto_utau, #collab_sint, #duo_vocal) — Arma un dueto vocal',
      '  🥖 #tempo_bpm (#bpm_vocal, #ritmo_ust, #tempo_pista) — Fija o sugiere BPM',
      '  🥖 #respiracion_pista (#breath_utau, #respiro_voz, #aire_vocal) — Pausas de aire',
      '  🥖 #concierto_virtual (#live_vocaloid, #show_utau, #escenario_teto) — Escenario virtual',
      '  🥖 #mezcla_stems (#mix_vocal, #stems_ust, #master_voz) — Balance de stems',
      '  🥖 #perfil_sintetizador (#ficha_vocal, #info_utau, #bio_vocaloid) — Ficha de voz'
    ].join('\n')
  },
  {
    id: 'gifs',
    label: 'gifs',
    aliases: ['gifs', 'gif', 'acciones', 'reacciones', 'cariño', 'bromas'],
    content: [
      '🌀 *07 · GIFS & ACCIONES*',
      '  🥖 *Cariño:* #cookie #cuddle #feed #handhold #highfive #hug #kiss #love #pat #peck #tea',
      '  🥖 *Alegría:* #celebrate #clap #dance #happy #jump #laugh #nod #smile #thumbsup #wave #wink',
      '  🥖 *Ánimo:* #angry #blush #cringe #cry #dramatic #facepalm #pout #sad #scared #scream #sigh #yawn',
      '  🥖 *Miradas:* #bleh #lurk #shy #smug #stare #surprised',
      '  🥖 *Bromas:* #baka #bite #bonk #kill #killall #lick #patear #poke #psycho #punch #push #shoot #slap #step #tickle',
      '  🥖 *Diario:* #bored #drunk #eat #heat #nom #nope #run #shrug #sleep #think'
    ].join('\n')
  },
  {
    id: 'stickers',
    label: 'stickers',
    aliases: ['stickers', 'sticker', 'estampa', 'cromo', 'visual'],
    content: [
      '🌀 *08 · ESTAMPAS & VISUAL*',
      '  🥖 #estampa (#cromo, #fichaimg) — Imagen, GIF o clip a sticker',
      '  🥖 #vozestampa (#eco, #canto) — Sticker + nota de voz/audio',
      '  🥖 #desarma (#extrae, #aimg) — Saca la imagen de un sticker',
      '  🥖 #rotulo (#pie, #leyenda) — Añade texto a imagen o sticker',
      '  🥖 #espejo (#voltea, #reflejo) — Voltea horizontalmente'
    ].join('\n')
  },
  {
    id: 'juegos',
    label: 'juegos',
    aliases: ['juegos', 'juego', 'azar', 'suerte', 'dado', 'trivia'],
    content: [
      '🌀 *09 · JUEGOS & SUERTE*',
      '  🥖 #lanzamiento (#dado, #tirada) — Dado o número aleatorio',
      '  🥖 #veredicto (#elige, #sorteo) — Elige entre opciones con /',
      '  🥖 #trivia (#pregunta, #quiz) — Ronda rápida de preguntas',
      '  🥖 #piedrapapel (#ppt, #duelo_manos) — Reto contra Teto'
    ].join('\n')
  },
  {
    id: 'grupo',
    label: 'grupo',
    aliases: ['grupo', 'relaciones', 'dinamicas', 'social', 'quimica'],
    content: [
      '🌀 *10 · GRUPO & CHISPAS*',
      '  🥖 #quimica (#chispas, #afinidades) — Mide química o dinámica',
      '  🥖 #encuesta (#votacion, #sondeo) — Votación rápida en el chat',
      '  🥖 #ranking (#top, #podio) — Top de actividad o puntos',
      '  🥖 #presentacion (#bienvenida) — Saludo para quien llega'
    ].join('\n')
  },
  {
    id: 'utilidades',
    label: 'utilidades',
    aliases: ['utilidades', 'util', 'texto', 'creatividad', 'herramientas'],
    content: [
      '🌀 *11 · TEXTO & INGENIO*',
      '  🥖 #pista (#dato, #curiosidad) — Un dato curioso sin rodeos',
      '  🥖 #definicion (#significado, #glosario) — Explica con estilo Teto',
      '  🥖 #traduce (#versiona, #idioma_texto) — Traduce o adapta texto',
      '  🥖 #reformula (#reescribe, #mejora) — Cambia el tono de un texto'
    ].join('\n')
  },
  {
    id: 'musica',
    label: 'musica',
    aliases: ['musica', 'música', 'ritmo', 'vocal', 'anime', 'indie', 'lore_teto'],
    content: [
      '🌀 *12 · RITMO, VOCAL & LORE*',
      '  🥖 #cancion (#tema, #pista_mus) — Sugiere canción según el ánimo',
      '  🥖 #letra_vibra (#estrofa, #verso_teto) — Estrofa o idea con ritmo',
      '  🥖 #lore_check (#dato_teto, #trivia_teto) — Dato o trivia de Teto',
      '  🥖 #frase_iconica (#cita_teto, #slogan) — Frase con gancho'
    ].join('\n')
  },
  {
    id: 'admin',
    label: 'admin',
    aliases: ['admin', 'administracion', 'administración', 'seguridad', 'mantenimiento'],
    content: [
      '🌀 *13 · CONTROL & MANTENIMIENTO*',
      '  🥖 #admin_check (#permisos, #rol_chat) — Revisa permisos del chat',
      '  🥖 #antispam (#freno, #moderacion) — Control básico anti-flood',
      '  🥖 #diagnostico (#salud, #check_bot) — Estado de memoria y red',
      '  🥖 #respaldo (#backup, #exporta_mem) — Respaldo seguro de datos'
    ].join('\n')
  },
  {
    id: 'descargas',
    label: 'descargas',
    aliases: ['descargas', 'bobina', 'horno_dl', 'cromo_url'],
    content: [
      '🌀 *14 · DESCARGAS*',
      '  🥖 #horno_audio (#pista_teto, #eco_mp3) — Audio desde enlace',
      '  🥖 #bobina_teto (#cinta_mp4, #rollo_dl) — Video MP4 (hasta 720p)',
      '  🥖 #pirueta_tt (#rulo_clip, #pasarela_dl) — Clip de TikTok',
      '  🥖 #cromo_url (#lamina_dl, #ficha_url) — Imagen directa por URL'
    ].join('\n')
  }
]

function normalizeQuery(value = ''): string {
  return String(value)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s_-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function findSection(query = ''): MenuSection | null {
  const clean = normalizeQuery(query)
  if (!clean) return null

  for (const sec of SECTIONS) {
    const pool = [sec.id, sec.label, ...(sec.aliases || [])].map(normalizeQuery)
    if (pool.includes(clean)) return sec
  }

  for (const sec of SECTIONS) {
    const pool = [sec.id, sec.label, ...(sec.aliases || [])].map(normalizeQuery)
    if (pool.some(item => item.includes(clean) || clean.includes(item))) return sec
  }

  return null
}

function applyPrefix(text: string, prefix = '#'): string {
  if (!prefix || prefix === '#') return text
  return text.replace(/(^|[\s🥖])#/g, `$1${prefix}`)
}

function formatSectionsList(prefix = '#'): string {
  const lines = SECTIONS.map((sec, idx) => {
    const num = String(idx + 1).padStart(2, '0')
    const tags = Array.from(new Set([sec.label, ...(sec.aliases || [])])).join(', ')
    return `🌀 *${num} · ${sec.label}* — _variantes:_ ${tags}`
  }).join('\n')

  return [
    TETO_TOP,
    '♦ *SECCIONES DE KASANE TETO*',
    TETO_MID,
    lines,
    TETO_MID,
    `🥖 *Ejemplo:* \`${prefix}menu gacha\``,
    TETO_BOT
  ].join('\n')
}

async function resolveYtdlpExecutable(): Promise<string | null> {
  if (fs.existsSync(YTDLP_BIN_PATH)) {
    await fs.promises.chmod(YTDLP_BIN_PATH, 0o755).catch(() => {})
    return YTDLP_BIN_PATH
  }

  try {
    await fs.promises.mkdir(BIN_DIR, { recursive: true })
    const res = await fetch(YTDLP_RELEASE_URL, { redirect: 'follow' })
    if (!res.ok) return null
    const arrayBuf = await res.arrayBuffer()
    await fs.promises.writeFile(YTDLP_BIN_PATH, Buffer.from(arrayBuf))
    await fs.promises.chmod(YTDLP_BIN_PATH, 0o755)
    return YTDLP_BIN_PATH
  } catch (err) {
    console.error('[PTV] No se pudo preparar yt-dlp:', err)
    return null
  }
}

async function ensurePtvVideo(): Promise<boolean> {
  if (fs.existsSync(PTV_PATH)) {
    const stat = await fs.promises.stat(PTV_PATH).catch(() => null)
    if (stat && stat.size > 0) return true
  }

  if (ptvDownloadPromise) {
    return ptvDownloadPromise
  }

  ptvDownloadPromise = (async () => {
    try {
      const ytdlpExecutable = await resolveYtdlpExecutable()
      if (!ytdlpExecutable) return false

      await fs.promises.mkdir(MEDIA_DIR, { recursive: true })
      const tempPath = `${PTV_PATH}.part.mp4`

      await execFileAsync(
        ytdlpExecutable,
        ['-S', '+size', '--no-playlist', '-o', tempPath, PTV_TIKTOK_URL],
        { timeout: 120_000 }
      )

      const resolvedTemp = fs.existsSync(tempPath)
        ? tempPath
        : fs.existsSync(`${tempPath}.mp4`)
          ? `${tempPath}.mp4`
          : null

      if (!resolvedTemp) return false

      await fs.promises.rename(resolvedTemp, PTV_PATH)
      const finalStat = await fs.promises.stat(PTV_PATH).catch(() => null)
      return Boolean(finalStat && finalStat.size > 0)
    } catch (err) {
      console.error('[PTV] Error descargando con yt-dlp:', err)
      return false
    } finally {
      ptvDownloadPromise = null
    }
  })()

  return ptvDownloadPromise
}

async function sendOptionalPtv(
  sock: WASocket,
  chatId: string,
  msg?: proto.IWebMessageInfo
): Promise<void> {
  const ready = await ensurePtvVideo()
  if (!ready || !fs.existsSync(PTV_PATH)) return

  try {
    const videoBuffer = await fs.promises.readFile(PTV_PATH)
    await sock.sendMessage(
      chatId,
      { video: videoBuffer, ptv: true },
      msg ? { quoted: msg as never } : undefined
    )
  } catch (err) {
    console.error('[PTV] Error enviando video nota:', err)
  }
}

async function sendMenuPayload(
  sock: WASocket,
  chatId: string,
  fullText: string,
  mentions: string[] = [],
  msg?: proto.IWebMessageInfo
) {
  const quoteOpt = msg ? { quoted: msg as never } : undefined
  const imagePath = resolveMenuImagePath()

  if (!imagePath) {
    return sock.sendMessage(chatId, { text: fullText, mentions }, quoteOpt)
  }

  try {
    const imageBuffer = await fs.promises.readFile(imagePath)
    return sock.sendMessage(
      chatId,
      { image: imageBuffer, caption: fullText, mentions },
      quoteOpt
    )
  } catch {
    return sock.sendMessage(chatId, { text: fullText, mentions }, quoteOpt)
  }
}

export const menuCommand: BotCommand = {
  name: 'repertorio',
  aliases: ['cartel', 'indice'],
  category: 'Sistema, prefijo y control',
  description: 'Envía PTV (si existe) y un solo mensaje con imagen y el menú o sección de Kasane Teto.',

  async execute({ sock, chatId, senderId, msg, rawArgs, chatRecord, userRecord, store }: CommandContext) {
    const prefix = getChatPrefix(chatRecord)
    const userTag = (senderId || '').split('@')[0] || 'usuario'
    const mood = chatRecord?.mood || 'tsundere_animada'
    const affection = userRecord?.affection ?? 10
    const query = (rawArgs || '').trim()
    const mentions = senderId ? [senderId] : []

    if (query) {
      if (['secciones', 'lista', 'categorias', 'categorías'].includes(normalizeQuery(query))) {
        await sendOptionalPtv(sock, chatId, msg)
        const listText = formatSectionsList(prefix)
        await sendMenuPayload(sock, chatId, listText, mentions, msg)
        return
      }

      const section = findSection(query)
      if (!section) {
        await sock.sendMessage(
          chatId,
          {
            text: `¡Hmph! No existe ninguna sección llamada *"${query}"*, @${userTag}. No te inventes nombres.\n\n${formatSectionsList(prefix)}`,
            mentions
          },
          msg ? { quoted: msg as never } : undefined
        )
        return
      }

      await sendOptionalPtv(sock, chatId, msg)
      const sectionBody = applyPrefix(section.content, prefix)
      const text = [
        TETO_TOP,
        '♦ *KASANE TETO · SECCIÓN ACTIVA*',
        `🌀 *Prefijo:* \`${prefix}\` · *Humor:* ${mood} · *Afinidad:* ${affection}`,
        TETO_MID,
        sectionBody,
        TETO_MID,
        `🥖 *Tip:* Usa \`${prefix}menu secciones\` para ver todas las categorías.`,
        TETO_BOT
      ].join('\n')

      await sendMenuPayload(sock, chatId, text, mentions, msg)
      return
    }

    await sendOptionalPtv(sock, chatId, msg)

    const systemPanel = getSystemPanel(sock, store)
    const header = [
      TETO_TOP,
      '♦ *KASANE TETO · REPERTORIO*',
      getTetoMoodHeader(mood, affection, userTag),
      TETO_MID,
      systemPanel,
      `♦ *Prefijo*  : \`${prefix}\` *(humor: ${mood} · afinidad: ${affection})*`,
      TETO_MID
    ].join('\n')

    const body = SECTIONS.map(sec => applyPrefix(sec.content, prefix)).join('\n\n')
    const footer = [
      TETO_MID,
      `🥖 Pide una sección con \`${prefix}menu <sección>\` o cambia el prefijo con \`${prefix}llave <símbolo>\`.`,
      '🌀 No me dejes sola mucho tiempo, ¿vale?',
      TETO_BOT
    ].join('\n')

    const fullText = `${header}\n\n${body}\n${footer}`
    await sendMenuPayload(sock, chatId, fullText, mentions, msg)
  }
}
