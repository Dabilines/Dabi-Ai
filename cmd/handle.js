import c from "chalk"
import fs from "fs"
import p from "path"
import EventEmitter from "events"
import { getMessageContent } from '../system/msg.js'
import { role } from '../system/db/data.js'
import { own, prem, mod, botCtt } from '../system/helper.js'
import { cekSpam, _tax } from '../system/function.js'
import { ocrs } from './ocrs.js'
import { pathToFileURL, fileURLToPath } from "url"

const filename = fileURLToPath(import.meta.url),
      dirname = p.dirname(filename),
      dir = p.join(dirname, './command')

function setTrialBuff(chat) {
  const now = Date.now(),
        data = global.trialBuff.get(chat.sender)

  if (data && now - data.start < 12e4) return

  global.trialBuff.set(chat.sender, {
    buff: {
      2: 'pemakaian bot'
    },
    start: now
  })

  setTimeout(() => {
    const cur = global.trialBuff.get(chat.sender)

    if (cur?.start === now) global.trialBuff.delete(chat.sender)
  }, 12e4)
}

function getTrialBuff(chat) {
  const data = global.trialBuff.get(chat.sender)

  if (!data) return setTrialBuff(chat)

  return data && Date.now() - data.start < 12e4 ? data : null
}

const _idCmd = def => {
  const fl = def.file || 'unknown',
        name = (def.name || 'noname').toLowerCase().trim().split(/\s+/).join('+'),
        cmds = [].concat(def.cmd || []).map(x => x.toLowerCase()).sort().join('+')

  return `file=${fl}&name=${name}&cmd=${cmds}`
}

class CmdEmitter extends EventEmitter {
  on(def, listener) {
    if (typeof def !== "object" || !def.cmd || !def.run)
      return super.on(def, listener)

    def.name && (this.pluginName = def.name)

    const cmds = Array.isArray(def.cmd) ? def.cmd : [def.cmd]

    def.discmd ??= []
    def.file ??= global.lastCmdUpdate?.file
    def.call ??= 0
    def.err ??= 0
    def.set ??= Date.now()
    def.id ??= _idCmd(def)
    def.handlers ??= new Map()

    for (const c2 of cmds) {
      const lc = c2.toLowerCase()

      const handler = async (xp, m, extra) => {
        try {
          if (def.owner && !def.mod && !own(m) || def.mod && !(own(m) || mod(m))) return
          def.call += 1
          await botCtt(xp, m, () => def.run(xp, m, extra))
        } catch (e) {
          def.err = (def.err || 0) + 1
          err(c.redBright.bold(`Error ${def.name || c2}: `), e)
        }
      }

      super.on(lc, handler)
      def.handlers.set(lc, handler)
    }

    ;(this.cmd ??= []).push(def)
  }
}

const ev = new CmdEmitter()

const cmdDistance = (a, b) => {
  const al = a.length,
        bl = b.length

  if (Math.abs(al - bl) > 2) return 3

  let prev = Array.from({ length: bl + 1 }, (_, i) => i),
      curr = []

  for (let i = 1; i <= al; i++) {
    curr = [i]

    for (let j = 1; j <= bl; j++)
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))

    prev = curr
  }

  return prev[bl]
}

async function correctCmd(xp, m, prefix, cmd) {
  try {
    const chat = global.chat(m, xp),
          parts = (cmd || '').toLowerCase().trim().split(/\s+/).filter(Boolean),
          inputs = [...new Set([parts[0], parts.length > 1 ? parts.slice(0, 2).join(' ') : null].filter(Boolean))],
          commands = [...new Set(ev.cmd.flatMap(v => [].concat(v.cmd || [])).map(v => v.toLowerCase().trim()).filter(Boolean))]

    if (!prefix || !inputs.length) return

    let best = null,
        distance = 3,
        ambiguous = !1

    for (const target of commands) {
      const distances = inputs.map(v => ({
        input: v,
        target,
        distance: cmdDistance(v, target)
      })),
      dist = Math.min(...distances.map(v => v.distance))

      if (dist < distance) {
        best = target
        distance = dist
        ambiguous = !1
      } else if (dist === distance && target !== best) ambiguous = !0
    }

    if (!best || distance > 2 || ambiguous || inputs.includes(best)) return

    await xp.sendMessage(chat.id, { text: `mungkin maksud anda ${prefix}${best}` }, { quoted: m })
  } catch (e) {
    saveErr(e, 'correctCmd')
  }
}

const syncDiscmd = () => {
  if (!ev.cmd?.length) return

  for (const cmd of ev.cmd)
    cmd.discmd = []

  for (const grp of Object.values(gc().key || {})) {
    const gid = grp?.id,
          dis = grp?.discmd || []

    if (!gid || !Array.isArray(dis)) continue

    for (const name of dis) {
      const target = ev.cmd.find(v => v.name?.toLowerCase() === name.toLowerCase() || v.cmd?.some(c => c.toLowerCase() === name.toLowerCase())
      )

      if (target && !target.discmd.includes(gid))
        target.discmd.push(gid)
    }
  }
}

const unloadFile = file => {
  if (!file || !ev.cmd) return

  const targets = ev.cmd.filter(x => x.file === file)
  if (!targets.length) return

  for (const t of targets) {
    if (t.handlers?.size) {
      for (const [cmd, fn] of t.handlers)
        ev.removeListener(cmd, fn)
    }
  }

  ev.cmd = ev.cmd.filter(x => x.file !== file)
}

const loadFile = async (f, reload = !0) => {
  try {
    const fp = p.join(dir, f),
          oldMap = new Map((ev.cmd ?? []).filter(x => x.file === f).map(x => [x.id, x])),
          originalOn = ev.on.bind(ev)

    reload ? unloadFile(f) : null

    ev.on = def => {
      if (typeof def !== 'object' || !def.cmd) return originalOn(def)

      def.file ??= f
      def.id ??= _idCmd(def)

      const cmds = Array.isArray(def.cmd) ? def.cmd : [def.cmd],
            id = def.id,
            old = oldMap.get(id)

      if (old) {
        const runSame = old.run === def.run,
              configSame = old.owner === def.owner && old.prefix === def.prefix && old.money === def.money && old.exp === def.exp,
              same = runSame && configSame

        if (same) return

        if (old.handlers?.size) {
          for (const [cmd, fn] of old.handlers)
            ev.removeListener(cmd, fn)
        }

        ev.cmd = ev.cmd.filter(x => x !== old)
      }

      def.set = Date.now()

      global.lastCmdUpdate = {
        name: cmds[0],
        file: f,
        time: Date.now()
      }

      originalOn(def)
    }

    const mod = await import(pathToFileURL(fp).href + `?update=${Date.now()}`),
          plugin = mod.default || mod

    typeof plugin === 'function' ? plugin(ev) : null

    ev.on = originalOn
    syncDiscmd()
  } catch (e) {
    log('file error', f)
    log('detail error:', e)
  }
}

const loadAll = async () => {
  const files = fs.readdirSync(dir).filter(x => x.endsWith(".js"))
  for (const f of files) await loadFile(f, !0)
  const total = ev.cmd ? ev.cmd.length : 0
  log(c.greenBright.bgGrey.bold(`Berhasil memuat ${total} cmd`))
}

const watch = () => {
  const Deb_timer = {}
  try {
    fs.watch(dir, (_, f) => {
      if (!f?.endsWith(".js")) return
      clearTimeout(Deb_timer[f])
      Deb_timer[f] = setTimeout(() => {
        log(c.cyanBright.bold(`${f} diedit`))
        loadFile(f, !0)
      }, 3e2)
    })
  } catch {
    for (const f of fs.readdirSync(dir).filter(x => x.endsWith(".js"))) {
      fs.watchFile(p.join(dir, f), () => {
        log(c.cyanBright.bold(`${f} diedit`))
        loadFile(f, !0)
      })
    }
  }
}

const handleCmd = async (m, xp, store) => {
  try {
    const { text } = getMessageContent(m)
    if (!text || !m.key) return

    const bank = JSON.parse(fs.readFileSync(p.join(dirname, '../system/db/bank.json'), 'utf-8')),
          pfx = [].concat(global.prefix),
          pre = pfx.find(v => text.startsWith(v)) || '',
          cmdText = pre ? text.slice(pre.length).trim() : text.trim(),
          [cmd, ...args] = cmdText.split(/\s+/),
          _cmdLow = cmd?.toLowerCase()

    if (!_cmdLow || await ocrs(xp, m)) return

    const chat = global.chat(m),
          sender = chat.sender?.replace(/@s\.whatsapp\.net$/, ''),
          usr = get.db(chat.sender),
          evData = ev.cmd?.find(v => v.name?.toLowerCase() === _cmdLow || v.cmd?.some(c => c.toLowerCase() === _cmdLow))

    if (!evData) return pre ? correctCmd(xp, m, pre, cmdText) : null
    if (evData.prefix ?? !0 ? !pre : pre) return

    if (chat.id?.endsWith('@g.us') && evData.discmd?.includes(chat.id)) return

    let sub = null

    if (evData.ocrs?.length && args[0]) {
      const check = args[0].toLowerCase()

      if (evData.ocrs.includes(check)) {
        sub = check
        args.shift()
      }
    }

    if (!usr ? (xp.sendMessage(chat.id, { text: 'ulangi' }, { quoted: m }), !0) : !usr?.prem?.status && await cekSpam(xp, m)) return

    const trial = getTrialBuff(chat),
          usrBuff = Object.keys(usr?.game?.buff || {}).map(v => +v).filter(v => !isNaN(v)),
          trialBuffs = Object.keys(trial?.buff || {}).map(v => +v).filter(v => !isNaN(v)),
          totalBuff = [...usrBuff, ...trialBuffs].reduce((a, b) => a + b, 0)

    let exp = evData.exp ?? 0.1,
        needSv = !1,
        cost = evData.money,
        expInt

    if (usr?.prem?.status === !0 || totalBuff > 0) usr?.prem?.status === !0 ? exp += .5 : exp += totalBuff / 10

    expInt = Math.round(exp * 10)

    if (usr) {
      usr.cmd = (usr.cmd || 0) + 1
      usr.exp = (usr.exp || 0) + expInt

      role()
      needSv = !0
    }

    if (usr?.prem?.status === !0 ? (cost = 0, !1) : !cost || cost <= 0) cost = await _tax(xp, m)

    if (!usr?.prem?.status && totalBuff > 0 && cost > 0) cost = Math.max(0, cost - totalBuff)

    if (cost > 0) {
      if ((usr.moneyDb?.money || 0) < cost) {
        if (evData.premium) return xp.sendMessage(chat.id, { text: global?.txtPrem || 'only premium' }, { quoted: m })

        return xp.sendMessage(chat.id, { text: `uang kamu tersisa Rp ${(usr.moneyDb?.money || 0).toLocaleString('id-ID')}\n` + `butuh: Rp ${cost.toLocaleString('id-ID')}` }, { quoted: m })
      }

      usr.moneyDb.money -= cost
      bank.key.saldo += cost

      fs.writeFileSync(
        p.join(dirname, '../system/db/bank.json'),
        JSON.stringify(bank, null, 2),
        'utf-8'
      )

      needSv = !0
    }

    if (needSv) await save.db()

    ev.emit(_cmdLow, xp, m, {
      args,
      chat,
      text,
      cmd: _cmdLow,
      prefix: pre,
      ocrs: sub,
      store
    })
  } catch (e) {
    err('error pada handleCmd', e)
  }
}

watch()
export { handleCmd, loadAll, syncDiscmd, ev }