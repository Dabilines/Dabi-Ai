import { DisconnectReason } from 'baileys'
import c from 'chalk'
import fs from 'fs'
import path from 'path'
import { loadJadibot } from '../system/jadibot.js'
import { channelFollow } from '../system/helper.js'
import { timerTebakDadu } from '../system/gamefunc.js'
import { connectWs } from './websocket.js'
import { fileURLToPath } from 'url'

const filename = fileURLToPath(import.meta.url),
      dirname = path.dirname(filename),
      sessionPath = path.join(dirname, './session')

async function initReadline() {
  if (global.rl && !global.rl.closed) return
  const { createInterface } = await import('readline')
  global.rl = createInterface({ input: process.stdin, output: process.stdout })
  global.q = t => new Promise(r => global.rl.question(t, r))
}

async function checkUpdate() {
  try {
    const local = JSON.parse(fs.readFileSync('./package.json', 'utf8')).version,
          res = await fetch('https://raw.githubusercontent.com/Dabilines/Dabi-Ai/main/package.json')

    if (!res.ok) throw new Error(`HTTP ${res.status}`)

    const { version, 'desc-up': desc} = await res.json()

    if (local !== version) log(c.bgGrey.white.bold(desc))
  } catch (e) {
    saveErr(e, 'checkUpdate')
  }
}

const removeSessi = async restart => {
  try {
    fs.existsSync(sessionPath) ? fs.rmSync(sessionPath, { recursive: !0, force: !0 }) : log(c.redBright.bold('Folder session tidak ada:', sessionPath))
  } catch (e) {
    err(c.redBright.bold('Gagal hapus session:', e))
  }
  log(c.yellowBright.bold('Restarting...'))
  setTimeout(restart, 5e2)
}

const handleSessi = async (msg, restart) => {
  err(c.redBright.bold('Session error:'), msg)
  await initReadline()
  log('Hapus Session & restart? (y/n)')
  const ans = await q(c.yellowBright.bold(''))
  if (['y', 'ya'].includes(ans.toLowerCase())) {
    await removeSessi(restart)
  } else {
    log(c.greenBright.bold('Bot dihentikan'))
    process.exit(0)
  }
}

let retryCount = 0, retryTimeout = null
const tryReconnect = async restart => {
  if (++retryCount <= 3) return restart()
  if (retryCount <= 6) {
    if (retryCount === 4) {
      retryTimeout = setTimeout(() => {
        retryTimeout = null
        restart()
      }, 6e4)
      return
    }
    return restart()
  }
  log(c.redBright.bold('Reconnect gagal'))
  retryCount = 0
  retryTimeout && clearTimeout(retryTimeout)
  await handleSessi('Session bermasalah', restart)
}

function evConnect(xp, restart) {
  xp.ev.on('connection.update', async ({ connection, lastDisconnect }) => {
    if (connection === 'close') {
      const r = lastDisconnect?.error?.output?.statusCode

      switch (r) {
        case DisconnectReason.badSession:
          retryCount = 0
          if (retryTimeout) {
            clearTimeout(retryTimeout)
            retryTimeout = null
          }
          return restart()

        case DisconnectReason.loggedOut:
          return handleSessi('Logout dari perangkat lain', restart)

        case DisconnectReason.connectionClosed:
        case DisconnectReason.connectionLost:
        case DisconnectReason.timedOut:
        case 428:
          return tryReconnect(restart)

        case DisconnectReason.restartRequired:
          return restart()

        default:
          return tryReconnect(restart)
      }
    }

    if (connection === 'connecting')
      log(c.yellowBright.bold('Menyambungkan...'))

    if (connection === 'open') {
      log(c.greenBright.bold('Terhubung'))
      retryCount = 0

      await checkUpdate()
      await channelFollow(xp, idCh)
      await timerTebakDadu(xp)
      connectWs(xp)

      try {
        await loadJadibot()
      } catch (e) {
        err('error pada koneksi', e)
      }
    }
  })
}

function jadibotConnect(xp, restart, sessiFol, from) {
  let reconnectCount = 0,
      reconnectTimer = null,
      reconnecting = !1,
      closed = !1,
      sessi = from

  const reconnect = () => {
    if (reconnecting || closed) return
    reconnecting = !0

    reconnectCount++

    const run = async () => {
      reconnectTimer = null

      try {
        await restart()
      } catch (e) {
        reconnecting = !1
        err(c.redBright.bold(`Gagal reconnect ${sessi}:`), e)
      }
    }

    if (reconnectCount >= 3) {
      reconnectCount = 0

      log(c.yellowBright.bold(`Reconnect ${sessi} dijeda 2 menit`))

      reconnectTimer = setTimeout(run, 12e4)
      return
    }

    run()
  }

  xp.ev.on('connection.update', async ({ connection, lastDisconnect }) => {
    if (closed) return

    if (connection === 'close') {
      const r = lastDisconnect?.error?.output?.statusCode

      log(c.redBright.bold(`${sessi} koneksi tertutup, status:`, r))

      if (r === 401 || r === 403) {
        closed = !0
        reconnecting = !0

        if (reconnectTimer) {
          clearTimeout(reconnectTimer)
          reconnectTimer = null
        }

        try {
          if (global.client?.[from] === xp)
            delete global.client[from]

          xp.ws?.close()

          if (sessiFol && fs.existsSync(sessiFol))
            fs.rmSync(sessiFol, { recursive: !0, force: !0 })

          log(c.redBright.bold(`${sessi} terkena ban, session dan koneksi dihapus`))
        } catch (e) {
          err(c.redBright.bold(`Gagal menghapus session ${sessi}:`), e)
        }

        return
      }

      return reconnect()
    }

    if (connection === 'connecting')
      log(c.yellowBright.bold(`menyambungkan ${sessi}...`))

    if (connection === 'open') {
      reconnecting = !1
      reconnectCount = 0

      if (reconnectTimer) {
        clearTimeout(reconnectTimer)
        reconnectTimer = null
      }

      log(c.greenBright.bold(`${sessi} berhasil terhubung`))

      await channelFollow(xp, idCh)
      await timerTebakDadu(xp)
      connectWs(xp)
    }
  })
}

export { evConnect, jadibotConnect, handleSessi }