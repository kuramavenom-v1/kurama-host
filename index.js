process.env["NODE_TLS_REJECT_UNAUTHORIZED"] = "1"

import "./config.js"

import cfonts from "cfonts"
import chalk from "chalk"
import pino from "pino"
import Pino from "pino"
import path, { join } from "path"
import fs, {
  readdirSync, unlinkSync, rmSync,
  existsSync, readFileSync, watch
} from "fs"
import readline from "readline"
import yargs from "yargs"
import { spawn } from "child_process"
import lodash from "lodash"
import syntaxerror from "syntax-error"
import NodeCache from "node-cache"
import { Boom } from "@hapi/boom"
import { createRequire } from "module"
import { fileURLToPath, pathToFileURL } from "url"
import { platform } from "process"
import { format } from "util"
import pkg from "google-libphonenumber"

import {
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
  makeCacheableSignalKeyStore,
  jidNormalizedUser,
} from "@whiskeysockets/baileys"

import { Low, JSONFile } from "lowdb"
import { makeWASocket as MakeSocket, protoType, serialize } from "./lib/simple.js"
import store from "./lib/store.js"

// ✅ FIX 1: cloudDBAdapter — dynamic import مع fallback بدل crash
let cloudDBAdapter = null
try {
  const mod = await import("./lib/cloudDBAdapter.js").catch(() => null)
  if (mod) cloudDBAdapter = mod.default || mod.cloudDBAdapter || null
} catch {}

const { PhoneNumberUtil } = pkg
const phoneUtil = PhoneNumberUtil.getInstance()
const { chain } = lodash
// ✅ FIX: حذفنا { CONNECTING } من ws — كانت import مش بتتستخدم خالص

process.setMaxListeners(50)

global.__filename = function filename(pathURL = import.meta.url, rmPrefix = platform !== "win32") {
  return rmPrefix
    ? /file:\/\/\//.test(pathURL) ? fileURLToPath(pathURL) : pathURL
    : pathToFileURL(pathURL).toString()
}
global.__dirname = function dirname(pathURL) {
  return path.dirname(global.__filename(pathURL, true))
}
global.__require = function require(dir = import.meta.url) {
  return createRequire(dir)
}

global.timestamp = { start: new Date() }
const __dirname = global.__dirname(import.meta.url)
global.opts = new Object(yargs(process.argv.slice(2)).exitProcess(false).parse())
global.prefix = new RegExp("^[#!./-]")

const yoruPurple = chalk.hex("#6B21A8")
const yoruViolet = chalk.hex("#8B5CF6")
const yoruRed = chalk.hex("#DC2626")
const yoruGold = chalk.hex("#F59E0B")
const yoruGray = chalk.hex("#6B7280")
const yoruBlade = chalk.hex("#C0C0C0")

function sleep(ms) { return new Promise(resolve => setTimeout(resolve, ms)) }

async function showYoruBanner() {
  console.clear()
  console.log(yoruRed("━".repeat(60)))
  console.log("")
  const yoruArt = [
    "                    ⠀⠀⠀⠀⣀⣤⣤⣤⣀⡀",
    "                 ⠀⠀⣠⣾⣿⣿⣿⣿⣿⣿⣿⣶⡄",
    "                ⠀⢀⣾⣿⣿⣿⠟⠋⠉⠉⠙⢿⣿⣿⡆",
    "                ⠀⣾⣿⣿⡟⠁⠀⠀⠀⠀⠀⠀⠹⣿⣿⡇",
    "                ⢸⣿⣿⡇⠀⠀⢀⣀⣀⠀⠀⠀⠀⣿⣿⡇",
    "                ⢸⣿⣿⡇⠀⣰⣿⣿⣿⣷⡀⠀⠀⣿⣿⡇",
    "                ⠀⣿⣿⣇⠀⢿⣿⣿⣿⣿⠇⠀⢠⣿⣿⠀",
    "         ═══╦═══⠀⠹⣿⣿⣆⠀⠈⠛⠛⠁⠀⣠⣿⣿⠃═══╦═══",
    "            ║    ⠀⠈⢿⣿⣿⣶⣤⣤⣤⣶⣿⣿⡿⠁   ║",
    "            ║      ⠀⠀⠙⠿⣿⣿⣿⣿⠿⠛⠁      ║",
    "        ████████████████████████████████████████████",
    "            ║           ⚔️  刀  ⚔️           ║",
    "            ╩                                ╩",
  ]
  for (const line of yoruArt) { console.log(yoruViolet(line)); await sleep(30) }
  console.log("")
  cfonts.say("YORU", { font: "block", align: "center", gradient: ["#6B21A8", "#DC2626"], independentGradient: true, transitionGradient: true, space: false })
  cfonts.say("War Devil - Chainsaw Man", { font: "console", align: "center", colors: ["#8B5CF6"] })
  console.log("")
  console.log(yoruPurple("╔══════════════════════════════════════════════════════╗"))
  console.log(yoruRed("║   ⚔️  『 WAR DEVIL BOT 』                            ║"))
  console.log(yoruViolet("║   🗡️  Name    : " + (global.botName || "YORU").padEnd(35) + " ║"))
  console.log(yoruViolet("║   👤  Owner   : " + (global.owner?.[0] || "Unknown").padEnd(35) + " ║"))
  console.log(yoruViolet("║   📦  Version : " + (global.botVersion || "1.0.0").padEnd(35) + " ║"))
  console.log(yoruPurple("╚══════════════════════════════════════════════════════╝"))
  console.log("")
  console.log(yoruRed("━".repeat(60)))
  console.log("")
}

await showYoruBanner()
protoType()
serialize()

const sessionDir = `./${global.sessions || "session"}`
const credsPath = `${sessionDir}/creds.json`

function nukeSessionFolder() {
  try {
    if (existsSync(sessionDir)) {
      rmSync(sessionDir, { recursive: true, force: true })
      console.log(yoruGold("  🧹 Session folder DELETED — fresh keys will be generated"))
    }
  } catch (e) {
    try {
      if (existsSync(sessionDir)) {
        readdirSync(sessionDir).forEach(f => {
          try { unlinkSync(join(sessionDir, f)) } catch {}
        })
      }
    } catch {}
  }
}

if (existsSync(credsPath)) {
  try {
    const tempCreds = JSON.parse(readFileSync(credsPath, "utf-8"))
    if (!tempCreds.registered) {
      console.log(yoruGold("  ⚠️ Ghost session detected — wiping for fresh code..."))
      nukeSessionFolder()
    }
  } catch {
    nukeSessionFolder()
  }
} else if (existsSync(sessionDir) && readdirSync(sessionDir).length > 0) {
  console.log(yoruGold("  ⚠️ Orphan session files found — cleaning..."))
  nukeSessionFolder()
}

// ✅ FIX 1: cloudDBAdapter مع check قبل ما تستخدمه
global.db = new Low(
  /https?:\/\//.test(global.opts["db"] || "") && cloudDBAdapter
    ? new cloudDBAdapter(global.opts["db"])
    : new JSONFile("database.json")
)
global.DATABASE = global.db
global.loadDatabase = async function loadDatabase() {
  if (global.db.READ) {
    return new Promise((resolve) =>
      setInterval(async function () {
        if (!global.db.READ) {
          clearInterval(this)
          resolve(global.db.data == null ? global.loadDatabase() : global.db.data)
        }
      }, 1000)
    )
  }
  if (global.db.data !== null) return
  global.db.READ = true
  await global.db.read().catch(console.error)
  global.db.READ = null
  global.db.data = {
    users: {},
    chats: {},
    stats: {},
    settings: {},
    ...(global.db.data || {}),
  }
  global.db.chain = chain(global.db.data)
}

// ✅ FIX 3: await loadDatabase — لازم تخلص قبل ما نكمل
await loadDatabase()

if (!global.opts["test"]) {
  setInterval(async () => {
    if (global.db.data) await global.db.write()
  }, 30 * 1000)
}

const { state, saveCreds } = await useMultiFileAuthState(global.sessions)

// ✅ FIX 5: NodeCache مع TTL معقول بدل infinite cache
const msgRetryCounterCache = new NodeCache({ stdTTL: 300, checkperiod: 60 })
const userDevicesCache = new NodeCache({ stdTTL: 300, checkperiod: 60 })

const { version } = await fetchLatestBaileysVersion()

let phoneNumber = global.botNumber
const methodCodeQR = process.argv.includes("qr")
const methodCode = !!phoneNumber || process.argv.includes("code")
const MethodMobile = process.argv.includes("mobile")

const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
const question = (text) => new Promise((resolve) => rl.question(text, resolve))

let opcion
if (methodCodeQR) opcion = "1"

if (!methodCodeQR && !methodCode && !existsSync(credsPath)) {
  do {
    opcion = await question(
      yoruPurple("⚔️ Choose connection method:\n") +
      yoruViolet("1. QR Code\n") +
      yoruGold("2. Pairing Code\n") +
      yoruBlade("--> ")
    )
    if (!/^[1-2]$/.test(opcion)) console.log(yoruRed("❌ Only 1 or 2"))
  } while (opcion !== "1" && opcion !== "2")
}

console.info = () => {}

const connectionOptions = {
  version,
  logger: pino({ level: "silent" }),
  printQRInTerminal: opcion == "1" || methodCodeQR,
  mobile: MethodMobile,
  browser: ["Ubuntu", "Chrome", "20.0.04"],
  auth: {
    creds: state.creds,
    keys: makeCacheableSignalKeyStore(
      state.keys,
      Pino({ level: "fatal" }).child({ level: "fatal" })
    ),
  },
  markOnlineOnConnect: false,
  generateHighQualityLinkPreview: true,
  syncFullHistory: false,
  getMessage: async (key) => {
    try {
      const jid = jidNormalizedUser(key.remoteJid)
      const msg = await store.loadMessage(jid, key.id)
      return msg?.message || ""
    } catch {
      return ""
    }
  },
  msgRetryCounterCache,
  userDevicesCache,
  defaultQueryTimeoutMs: undefined,
  keepAliveIntervalMs: 55_000,
}

global.conn = MakeSocket(connectionOptions)
conn.ev.on("creds.update", saveCreds)

let pairingCodeShown = false

// ✅ FIX — طلب كود الربط عن طريق event بدل setTimeout
// بنستنى الـ socket يوصل لـ "connecting" الأول عشان نضمن إنه جاهز
if (!existsSync(credsPath) && (opcion === "2" || methodCode)) {
  opcion = "2"

  if (!conn.authState.creds.registered) {
    let addNumber

    if (phoneNumber) {
      addNumber = phoneNumber.replace(/[^0-9]/g, "")
      rl.close()
    } else {
      do {
        phoneNumber = await question(
          yoruViolet("\n  🗡️  Enter your WhatsApp number:\n") +
          yoruGold("  Example: 201234567890\n") +
          yoruBlade("  --> ")
        )
        phoneNumber = phoneNumber.replace(/\D/g, "")
        if (!phoneNumber.startsWith("+")) phoneNumber = `+${phoneNumber}`
      } while (!await isValidPhoneNumber(phoneNumber))
      addNumber = phoneNumber.replace(/\D/g, "")
      rl.close()
    }

    // ✅ بنحفظ الرقم عشان نستخدمه في الـ event
    global._pairingNumber = addNumber

    // ✅ conn.ev في baileys مش بيدعم .once — بنعمل on/off يدوي
    const _pairingHandler = async (update) => {
      if (pairingCodeShown) return
      if (update.connection !== "connecting" && update.connection !== "open" && update.qr == null) return

      // شيل الـ listener فور ما شتغل عشان ما يتنفذش تاني
      conn.ev.off("connection.update", _pairingHandler)

      await sleep(3000)

      if (pairingCodeShown || conn.authState?.creds?.registered) return

      try {
        pairingCodeShown = true
        console.log(yoruGold("  📱 Requesting pairing code..."))
        let codeBot = await conn.requestPairingCode(global._pairingNumber)
        codeBot = codeBot?.match(/.{1,4}/g)?.join("-") || codeBot

        console.log("")
        console.log(yoruPurple("  ╔════════════════════════════════════════════════╗"))
        console.log(yoruRed("  ║         🗡️  YORU PAIRING CODE  🗡️              ║"))
        console.log(yoruPurple("  ╠════════════════════════════════════════════════╣"))
        console.log(yoruGold(`  ║              ${codeBot}                        ║`))
        console.log(yoruPurple("  ╠════════════════════════════════════════════════╣"))
        console.log(yoruViolet("  ║                                                ║"))
        console.log(yoruViolet("  ║  1. Open WhatsApp on your phone                ║"))
        console.log(yoruViolet("  ║  2. Settings > Linked Devices                  ║"))
        console.log(yoruViolet("  ║  3. Tap 'Link a Device'                        ║"))
        console.log(yoruViolet("  ║  4. Tap 'Link with phone number instead'       ║"))
        console.log(yoruViolet("  ║  5. TYPE the code above SLOWLY                 ║"))
        console.log(yoruViolet("  ║                                                ║"))
        console.log(yoruRed("  ║  ⚠️  NOT sent as SMS! TYPE it manually!         ║"))
        console.log(yoruGold("  ║  ⏰  Code expires in ~60 seconds                ║"))
        console.log(yoruViolet("  ║                                                ║"))
        console.log(yoruPurple("  ╚════════════════════════════════════════════════╝"))
        console.log("")
      } catch (e) {
        console.log(yoruRed(`  ❌ Code request failed: ${e.message}`))
        pairingCodeShown = false
      }
    }
    conn.ev.on("connection.update", _pairingHandler)
  }
}

conn.isInit = false

let isInit = true
let handler = await import("./handler.js")

global.reloadHandler = async function (restatConn) {
  try {
    const Handler = await import(`./handler.js?update=${Date.now()}`).catch(console.error)
    if (Object.keys(Handler || {}).length) handler = Handler
  } catch (e) {
    console.error(e)
  }

  if (restatConn) {
    const oldChats = global.conn.chats || {}
    try { global.conn.ws.close() } catch {}
    conn.ev.removeAllListeners()
    global.conn = MakeSocket(connectionOptions, { chats: oldChats })
    isInit = true
  }

  if (!isInit) {
    conn.ev.off("messages.upsert", conn.handler)
    conn.ev.off("connection.update", conn.connectionUpdate)
    conn.ev.off("creds.update", conn.credsUpdate)
  }

  conn.handler = handler.handler.bind(global.conn)
  conn.connectionUpdate = connectionUpdate.bind(global.conn)
  conn.credsUpdate = saveCreds.bind(global.conn, true)

  conn.ev.on("messages.upsert", conn.handler)
  conn.ev.on("connection.update", conn.connectionUpdate)
  conn.ev.on("creds.update", conn.credsUpdate)
  isInit = false
  return true
}

// ✅ FIX 2: حذفنا الـ block اللي كان فيه new Date(conn.ev) — كان dead code كامل

let pairingAttempts = 0

async function connectionUpdate(update) {
  const { connection, lastDisconnect, isNewLogin } = update
  global.stopped = connection

  if (isNewLogin) conn.isInit = true

  const isPairing = !conn.authState?.creds?.registered

  const code =
    lastDisconnect?.error?.output?.statusCode ||
    lastDisconnect?.error?.output?.payload?.statusCode

  if (code && code !== DisconnectReason.loggedOut && conn?.ws?.socket == null && !isPairing) {
    await global.reloadHandler(true).catch(console.error)
    global.timestamp.connect = new Date()
  }

  if (global.db.data == null) loadDatabase()

  if ((update.qr != 0 && update.qr != undefined) || methodCodeQR) {
    if (opcion == "1" || methodCodeQR) {
      console.log(yoruViolet("  🗡️ Scan the QR Code"))
    }
  }

  if (connection === "open") {
    pairingAttempts = 0
    pairingCodeShown = false

    const userName = conn.user?.name || conn.user?.verifiedName || "UNKNOWN"
    const now = new Date().toLocaleString("en-US")
    const pluginCount = Object.keys(global.plugins || {}).length

    try { await joinChannels(conn) } catch {}

    console.log("")
    console.log(yoruPurple("  ╔══════════════════════════════════════════════╗"))
    console.log(yoruRed("  ║        ⚔️  YORU HAS AWAKENED  ⚔️             ║"))
    console.log(yoruPurple("  ╠══════════════════════════════════════════════╣"))
    console.log(yoruViolet(`  ║  🗡️  User    : ${userName}`.padEnd(48) + "║"))
    console.log(yoruViolet(`  ║  📱  Number  : ${conn.user?.id?.split(":")[0] || "?"}`.padEnd(48) + "║"))
    console.log(yoruViolet(`  ║  📦  Plugins : ${pluginCount} commands`.padEnd(48) + "║"))
    console.log(yoruViolet(`  ║  📡  Status  : Connected`.padEnd(48) + "║"))
    console.log(yoruPurple("  ╚══════════════════════════════════════════════╝"))
    console.log("")

    try {
      const botJid = conn.user?.id || ""
      const selfJid = botJid.replace(/:\d+/, "").replace("@s.whatsapp.net", "") + "@s.whatsapp.net"
      await conn.sendMessage(selfJid, {
        text: `⚔️ *${global.botName || "YORU"} Connected!*\n⏰ ${now}\n📦 ${pluginCount} commands`,
      })
    } catch {}

    try {
      const rawLid = conn.user?.lid || ""
      if (rawLid?.includes("@lid")) {
        global.botLid = rawLid.split(":")[0].split("@")[0]
      }
    } catch {}
  }

  if (connection === "close") {
    const reason = new Boom(lastDisconnect?.error)?.output?.statusCode

    if (isPairing) {
      pairingAttempts++
      if (pairingAttempts > 30) {
        console.log(yoruRed("  ❌ Pairing timed out. Wait 2 minutes then restart."))
        process.exit(1)
      }
      if (pairingAttempts === 1) {
        console.log(yoruGold("  ⏳ Connecting... Enter the code on your phone!"))
      } else if (pairingAttempts % 5 === 0) {
        console.log(yoruGray(`  ... still waiting (${pairingAttempts}/30)`))
      }
      await sleep(10000)
      if (global.conn?.user) return
      await global.reloadHandler(true).catch(console.error)
      return
    }

    // ✅ FIX 4: loggedOut معالج صح — بيمسح السيشن ويوقف البوت
    if (reason === DisconnectReason.loggedOut) {
      console.log(yoruRed("  💀 Session logged out — deleting session and stopping..."))
      nukeSessionFolder()
      process.exit(0)
    } else if (reason === DisconnectReason.badSession) {
      console.log(yoruRed("  ⚠️ Bad session — delete session folder and restart"))
      nukeSessionFolder()
      process.exit(0)
    } else if (reason === DisconnectReason.connectionReplaced) {
      console.log(yoruRed("  ⚠️ Another session opened"))
    } else if ([401, 440, 428, 405].includes(reason)) {
      console.log(yoruRed(`  💀 Session ended (${reason}) — delete session folder and restart`))
      process.exit(0)
    } else {
      console.log(yoruViolet(`  🔄 Reconnecting... (${reason || "unknown"})`))
      await global.reloadHandler(true).catch(console.error)
    }
  }
}

// ━━━ Plugins ━━━
const pluginFolder = global.__dirname(join(__dirname, "./plugins/index"))
const pluginFilter = (filename) => /\.js$/.test(filename)
global.plugins = {}

async function filesInit() {
  const files = readdirSync(pluginFolder).filter(pluginFilter)
  // ✅ نحمل كل الـ plugins بالتسلسل عشان نتأكد إنهم كلهم اتحملوا
  for (const filename of files) {
    try {
      const file = global.__filename(join(pluginFolder, filename))
      const module = await import(file)
      global.plugins[filename] = module.default || module
    } catch (e) {
      console.error(`[plugin] ${filename}:`, e.message)
      delete global.plugins[filename]
    }
  }
}

// ✅ FIX — await filesInit قبل reloadHandler عشان الأوامر تكون جاهزة كلها
await filesInit()
console.log(yoruViolet(`  ⚔️ ${Object.keys(global.plugins).length} plugins loaded`))

// ✅ FIX — debounce على الـ hot-reload عشان fs.watch بيطلق event أكتر من مرة
const reloadDebounce = {}
global.reload = async (_ev, filename) => {
  if (!pluginFilter(filename)) return

  // لو في reload شغال لنفس الملف، ألغيه وابدأ من أول
  if (reloadDebounce[filename]) clearTimeout(reloadDebounce[filename])

  reloadDebounce[filename] = setTimeout(async () => {
    delete reloadDebounce[filename]

    const dir = global.__filename(join(pluginFolder, filename), true)

    if (filename in global.plugins) {
      if (existsSync(dir)) {
        console.log(` 🔄 '${filename}'`)
      } else {
        console.log(` 🗑️ '${filename}'`)
        delete global.plugins[filename]
        return
      }
    } else {
      console.log(` ✨ '${filename}'`)
    }

    const err = syntaxerror(readFileSync(dir), filename, {
      sourceType: "module",
      allowAwaitOutsideFunction: true,
    })
    if (err) {
      console.error(`❌ '${filename}'\n${format(err)}`)
      return
    }

    try {
      const module = await import(`${global.__filename(dir)}?update=${Date.now()}`)
      global.plugins[filename] = module.default || module
      global.plugins = Object.fromEntries(
        Object.entries(global.plugins).sort(([a], [b]) => a.localeCompare(b))
      )
      console.log(yoruGray(`  📦 Plugins: ${Object.keys(global.plugins).length} loaded`))
    } catch (e) {
      console.error(`❌ '${filename}'\n${format(e)}`)
    }
  }, 500) // ✅ 500ms debounce — يمنع التحميل المتكرر لنفس الملف
}

Object.freeze(global.reload)
watch(pluginFolder, global.reload)
await global.reloadHandler()

async function _quickTest() {
  const test = await Promise.all(
    [
      spawn("ffmpeg"),
      spawn("ffprobe"),
      spawn("ffmpeg", ["-hide_banner", "-loglevel", "error", "-filter_complex", "color", "-frames:v", "1", "-f", "webp", "-"]),
      spawn("convert"),
      spawn("magick"),
      spawn("gm"),
      spawn("find", ["--version"]),
    ].map((p) =>
      Promise.race([
        new Promise((r) => p.on("close", (c) => r(c !== 127))),
        new Promise((r) => p.on("error", () => r(false))),
      ])
    )
  )
  const [ffmpeg, ffprobe, ffmpegWebp, convert, magick, gm, find] = test
  global.support = Object.freeze({ ffmpeg, ffprobe, ffmpegWebp, convert, magick, gm, find })
  console.log(yoruGray(`  📦 ffmpeg:${ffmpeg ? "✅" : "❌"} convert:${convert || magick ? "✅" : "❌"}`))
}
_quickTest().catch(console.error)

setInterval(() => {
  if (global.stopped === "close" || !conn || !conn.user) return
  try {
    const d = join(__dirname, "tmp")
    if (!existsSync(d)) return
    readdirSync(d).forEach((f) => {
      try { unlinkSync(join(d, f)) } catch {}
    })
  } catch {}
}, 1000 * 60 * 4)

setInterval(() => {
  if (global.stopped === "close" || !conn || !conn.user) return
  try {
    if (!existsSync(sessionDir)) return
    const preKeys = readdirSync(sessionDir).filter(f => f.startsWith("pre-key-"))
    if (preKeys.length > 500) {
      preKeys.sort()
      const toDelete = preKeys.slice(0, preKeys.length - 300)
      for (const f of toDelete) {
        try { unlinkSync(join(sessionDir, f)) } catch {}
      }
      console.log(yoruGray(`  🧹 Cleaned ${toDelete.length} old pre-keys (kept 300)`))
    }
  } catch {}
}, 1000 * 60 * 60)

async function isValidPhoneNumber(number) {
  try {
    number = number.replace(/\s+/g, "")
    if (number.startsWith("+521")) number = number.replace("+521", "+52")
    return phoneUtil.isValidNumber(phoneUtil.parseAndKeepRawInput(number))
  } catch {
    return false
  }
}

async function joinChannels(sock) {
  if (!global.ch) return
  for (const value of Object.values(global.ch)) {
    if (typeof value === "string" && value.endsWith("@newsletter")) {
      await sock.newsletterFollow(value).catch(() => {})
    }
  }
}

process.on("uncaughtException", console.error)
process.on("unhandledRejection", (reason) => {
  console.error(yoruRed("  ⚠️ " + reason))
})
