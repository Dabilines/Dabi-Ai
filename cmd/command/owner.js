import fs from 'fs'
import path from 'path'
import AdmZip from "adm-zip"
import { exec } from 'child_process'
import { jadiBot } from '../../system/jadibot.js'
import { fileURLToPath } from 'url'

const filename = fileURLToPath(import.meta.url),
      dirname = path.dirname(filename),
      config = path.join(dirname, '../../system/set/config.json'),
      pkg = JSON.parse(fs.readFileSync(path.join(dirname, '../../package.json'))),
      temp = path.join(dirname, '../../temp')

export default function owner(ev) {
  ev.on({
    name: 'add buff',
    cmd: ['addbuff'],
    tags: 'Owner Menu',
    desc: 'menambahkan buff ke pengguna',
    owner: !0,
    mod: !0,
    premium: !1,
    prefix: !0,
    money: 1,
    exp: 0.1,

    run: async (xp, m, {
      args,
      chat,
      cmd,
      prefix
    }) => {
      try {
        const txt = args.join(' '),
              [rawTarget, rawAmt, ...rawDesc] = txt.split('|').map(v => v.trim()),
              amt = Number(rawAmt),
              dsc = rawDesc.join(' | '),
              q = chat.quoted?.id?.[0],
              num = rawTarget ? (rawTarget.includes('@') ? rawTarget : `${trimSender(rawTarget)}@s.whatsapp.net`) : null,
              trgRaw = q || num

        if (!trimSender(trgRaw) || !amt || !dsc) return xp.sendMessage(chat.id, { text: `contoh:\n${prefix}${cmd} 6281234567890 | 5 | buff lain\n(reply pesan) ${prefix}${cmd} | 5 | buff lain` }, { quoted: m })

        const usr = get.db(trgRaw)

        if (!usr) return xp.sendMessage(chat.id, { text: 'pengguna tidak ditemukan' }, { quoted: m })

        usr.game.buff ??= {}
        usr.game.buff[amt] = dsc
        save.db()

        xp.sendMessage(chat.id, { text: `@${trimSender(trgRaw)} berhasil ditambahkan buff ${amt}`, mentions: [trgRaw] }, { quoted: m })
      } catch (e) {
        err(`error pada ${cmd}`, e)
        call(xp, e, m, cmd)
      }
    }
  })

  ev.on({
    name: 'add cost rampok',
    cmd: ['addrampok', 'addcostrampok'],
    tags: 'Owner Menu',
    desc: 'menambahkan cost rampok',
    owner: !0,
    mod: !0,
    premium: !1,
    prefix: !0,
    money: 1,
    exp: 0.1,

    run: async (xp, m, {
      args,
      chat,
      cmd,
      prefix
    }) => {
      try {
        const usr = chat.quoted.id?.[0],
              raw = args && args[0] ? args[0] : null,
              num = raw ? global.number(raw) + '@s.whatsapp.net' : null,
              target = usr || num

        if (!target) return xp.sendMessage(chat.id, { text: `reply/tag atau masukan nomor\ncontoh: ${prefix}${cmd} ${trimSender(chat.sender)} 1` }, { quoted: m })

        const data = get.db(target),
              amnt = Number(args[1]) || Number(args[0])

        if (!data || amnt < 1) return xp.sendMessage(chat.id, { text: !data ? 'pengguna belum terdaftar' : 'jumlah cost tidak valid'}, { quoted: m })

        data.game.robbery.cost += amnt
        save.db()

        await xp.sendMessage(chat.id, { text: `berhasil menambahkan ${amnt} ke cost rampok @${trimSender(data?.jid ?? data?.lid)}`, mentions: [target?.includes('@s.whatsapp.net') ? target : target + '@s.whatsapp.net'] }, { quoted: m })
      } catch (e) {
        err(`error pada ${cmd}`, e)
        call(xp, e, m, cmd)
      }
    }
  })

  ev.on({
    name: 'add debuff',
    cmd: ['adddebuff'],
    tags: 'Owner Menu',
    desc: 'menambahkan debuff ke pengguna',
    owner: !0,
    mod: !0,
    premium: !1,
    prefix: !0,
    money: 1,
    exp: 0.1,

    run: async (xp, m, {
      args,
      chat,
      cmd,
      prefix
    }) => {
      try {
        const txt = args.join(' '),
              [rawTarget, rawAmt, ...rawDesc] = txt.split('|').map(v => v.trim()),
              amt = Number(rawAmt),
              dsc = rawDesc.join(' | '),
              q = chat.quoted.id?.[0],
              men = chat.mentions?.[0],
              num = rawTarget ? global.number(rawTarget) : null,
              trgRaw = q || men || num
 
        if (!trgRaw || !amt || !dsc) return xp.sendMessage(chat.id, { text: `contoh:\n${prefix}${cmd} @pengguna | 5 | debuff lain\n${prefix}${cmd} 6281234567890 | 5 | debuff lain\n(reply pesan) ${prefix}${cmd} | 5 | debuff lain` }, { quoted: m })

        const usr = get.db(trgRaw?.includes('@s.whatsapp.net') ? trgRaw : trgRaw + '@s.whatsapp.net')

        if (!usr) return xp.sendMessage(chat.id, { text: 'pengguna tidak ditemukan' }, { quoted: m })

        usr.game.debuff ??= {}
        usr.game.debuff[amt] = dsc
        save.db()

        xp.sendMessage(chat.id, { text: `@${trimSender(trgRaw)} berhasil ditambahkan debuff ${amt}`, mentions: [trgRaw?.includes('@s.whatsapp.net') ? trgRaw : trgRaw + '@s.whatsapp.net'] }, { quoted: m })
      } catch (e) {
        err(`error pada ${cmd}`, e)
        call(xp, e, m, cmd)
      }
    }
  })

  ev.on({
    name: 'add moderator',
    cmd: ['addmod', 'addmoderator'],
    tags: 'Owner Menu',
    desc: 'menambahkan moderator',
    owner: !0,
    premium: !1,
    prefix: !0,
    money: 1,
    exp: 0.1,

    run: async (xp, m, {
      args,
      chat,
      cmd,
      prefix
    }) => {
      try {
        const raw = args?.join(' ') || '',
              [botRaw, modRaw] = raw.split('|').map(v => v.trim()),
              quotedId = chat.quoted?.id?.[0],
              botNum = botRaw ? botRaw.replace(/\D/g, '') : null,
              modNum = modRaw ? modRaw.replace(/\D/g, '') : null,
              botJid = botNum ? toJid(botNum, xp) : null,
              modJid = quotedId ? toJid(quotedId, xp) : modNum ? toJid(modNum, xp) : null,
              bot = botJid ? trimSender(botJid) : null,
              mod = modJid ? trimSender(modJid) : null

        if (!bot || !mod) return xp.sendMessage(chat.id, { text: `Masukkan nomor bot dan moderator\nContoh:\n${prefix}${cmd} nomor jadibot | nomor moderator\n${prefix}${cmd} nomor jadibot sambil reply/tag moderator` }, { quoted: m })

        if (!Object.hasOwn(global.client || {}, bot)) return xp.sendMessage(chat.id, { text: 'Nomor belum terdaftar jadi bot' }, { quoted: m })

        const cfg = JSON.parse(fs.readFileSync(config, 'utf-8')),
              moderator = cfg.ownerSetting.moderator ||= {}

        if (moderator[bot]) return xp.sendMessage(chat.id, { text: 'Nomor bot sudah memiliki moderator' }, { quoted: m })

        moderator[bot] = mod

        fs.writeFileSync(config, JSON.stringify(cfg, null, 2), 'utf-8')

        await xp.sendMessage(chat.id, { text: `Moderator berhasil ditambahkan\nBot: @${bot}\nModerator: @${mod}`,mentions: [botJid.includes('@s.whatsapp.net') ? botJid : `${botJid}@s.whatsapp.net`, modJid.includes('@s.whatsapp.net') ? modJid : `${modJid}@s.whatsapp.net`] }, { quoted: m })
      } catch (e) {
        err(`error pada ${cmd}`, e)
        call(xp, e, m, cmd)
      }
    }
  })

  ev.on({
    name: 'add owner',
    cmd: ['addowner'],
    tags: 'Owner Menu',
    desc: 'menambahkan owner',
    owner: !0,
    premium: !1,
    prefix: !0,
    money: 1,
    exp: 0.1,

    run: async (xp, m, {
      args,
      chat,
      cmd
    }) => {
      try {
        const q = chat.quoted.id?.[0],
              raw = args?.length ? args.join(' ') : null,
              num = raw ? global.number(raw) : null,
              trgRaw = toJid(xp, q || num)

        if (!trimSender(trgRaw)) return xp.sendMessage(chat.id, { text: 'reply/tag/masukan nomor nya' }, { quoted: m })

        const cfg = JSON.parse(fs.readFileSync(config, 'utf-8'))

        if (cfg.ownerSetting?.ownerNumber.includes(trimSender(trgRaw))) return xp.sendMessage(chat.id, { text: 'nomor sudah ada' }, { quoted: m })

        cfg.ownerSetting.ownerNumber.push(trimSender(trgRaw))
        fs.writeFileSync(config, JSON.stringify(cfg, null, 2), 'utf-8')

        await xp.sendMessage(chat.id, { text: `@${trimSender(trgRaw)} berhasil ditambahkan`, mentions: [trgRaw.includes('@s.whatsapp.net') ? trgRaw : trgRaw + '@s.whatsapp.net'] }, { quoted: m })
      } catch (e) {
        err(`error pada ${cmd}`, e)
        call(xp, e, m, cmd)
      }
    }
  })

  ev.on({
    name: 'add money',
    cmd: ['addmoney', 'adduang'],
    tags: 'Owner Menu',
    desc: 'menambahkan uang ke target',
    owner: !0,
    mod: !0,
    premium: !1,
    prefix: !0,
    money: 1,
    exp: 0.1,

    run: async (xp, m, {
      args,
      chat,
      cmd,
      prefix
    }) => {
      try {
        if (!chat.group) return xp.sendMessage(chat.id, { text: 'perintah ini hanya bisa digunakan digrup' }, { quoted: m })

        const target = chat.quoted.id?.[0]

        if (!target) return xp.sendMessage(chat.id, { text: `reply/tag target\ncontoh: ${prefix}${cmd} @pengguna/reply 10000` }, { quoted: m })

        const usr = get.db(target),
              nominal = Number(args[1]) || Number(args[0])

        if ((!nominal || nominal < 1) || !usr) return xp.sendMessage(chat.id, { text: !usr ? 'pengguna belum terdaftar' : 'nominal tidak valid' }, { quoted: m })

        usr.moneyDb.moneyInBank += nominal
        save.db()

        await xp.sendMessage(chat.id, { text: `Rp ${nominal.toLocaleString('id-ID')} berhasil ditambahkan ke bank @${trimSender(target)}`, mentions: [target] }, { quoted: m })
      } catch (e) {
        err(`error pada ${cmd}`, e)
        call(xp, e, m, cmd)
      }
    }
  })

  ev.on({
    name: 'add white list',
    cmd: ['addwhitelist', 'addprem'],
    tags: 'Owner Menu',
    desc: 'menambahkan pengguna ke white list',
    owner: !0,
    premium: !1,
    prefix: !0,
    money: 1,
    exp: 0.1,

    run: async (xp, m, {
      args,
      chat,
      cmd
    }) => {
      try {
        const usr = chat.quoted.id?.[0],
              raw = args && args[0] ? args[0] : null,
              num = raw ? global.number(raw) + '@s.whatsapp.net' : null,
              target = usr || num

        if (!target) return xp.sendMessage(chat.id, { text: 'reply/tag/masukan nomor nya' }, { quoted: m })

        const usrdb = get.db(target)

        if (!usrdb || usrdb?.prem?.status) return xp.sendMessage(chat.id, { text: !usrdb ? 'pengguna belum terdaftar' : 'pengguna sudah premium' }, { quoted: m })

        usrdb.prem ??= {}
        usrdb.game.buff ??= {}
        usrdb.prem.status = !0
        usrdb.prem.start = global.time.timeIndo("Asia/Jakarta", "DD-MM-YYYY")
        usrdb.game.buff[5] = "pengguna premium"
        save.db()

        await xp.sendMessage(chat.id, { text: `@${trimSender(target)} berhasil ditambahkan ke pengguna premium`, mentions: [target.includes('@s.whatsapp.net') ? target : target + '@s.whatsapp.net'] }, { quoted: m })
      } catch (e) {
        err(`error pada ${cmd}`, e)
        call(xp, e, m, cmd)
      }
    }
  })

  ev.on({
    name: 'add exp',
    cmd: ['addexp'],
    tags: 'Owner Menu',
    desc: 'add exp pengguna',
    owner: !0,
    mod: !0,
    premium: !1,
    prefix: !0,
    money: 1,
    exp: 0.1,

    run: async (xp, m, {
      args,
      chat,
      cmd,
      prefix
    }) => {
      try {
        const target = chat.quoted.id?.[0],
              split = args.join(' ').split('|').map(v => v.trim())

        let Exp,
            user

        if (split.length > 1) {
          Exp = Number(split[0])

          if (!Exp || /^\d+$/.test(split[0]) && split[0].length > 12) return xp.sendMessage(chat.id, { text: `format salah\ncontoh:\n${prefix}${cmd} 1000 | 6285xxxx atau 1000 + reply/tag` }, { quoted: m })

          user = split[1] ? global.number(split[1]) + '@s.whatsapp.net' : target
        } else {
          Exp = Number(args[0])
          user = target
        }

        if (!user || !Exp) return xp.sendMessage(chat.id, { text: `reply/tag/masukan nomor nya\ncontoh:\n${prefix}${cmd} 1000\n${prefix}${cmd} 1000 | 6285xxxx` }, { quoted: m })

        const usr = get.db(user)

        if (!usr) return xp.sendMessage(chat.id, { text: 'pengguna belum terdaftar' }, { quoted: m })

        usr.exp += Exp
        save.db()

        await xp.sendMessage(chat.id, { text: `${Exp.toLocaleString('id-ID')} Exp berhasil ditambahkan ke @${trimSender(user)}`, mentions: [user] }, { quoted: m })
      } catch (e) {
        err(`error pada ${cmd}`, e)
        call(xp, e, m, cmd)
      }
    }
  })

  ev.on({
    name: 'auto blok',
    cmd: ['autoblock', 'autoblok'],
    tags: 'Owner Menu',
    desc: 'switch auto blok',
    owner: !0,
    premium: !1,
    prefix: !0,
    money: 1,
    exp: 0.1,

    run: async (xp, m, {
      args,
      chat,
      cmd,
      prefix
    }) => {
      try {
        const arg = args[0]?.toLowerCase(),
              cfg = JSON.parse(fs.readFileSync(config, 'utf-8')),
              input = arg === 'on',
              md = global.authBlock ? 'on' : 'off'

        if (!['on', 'off'].includes(arg)) return xp.sendMessage(chat.id, { text: `gunakan: ${prefix}${cmd} on/off\n\n${cmd}: ${md}` }, { quoted: m })

        cfg.ownerSetting.authBlock = input
        fs.writeFileSync(config, JSON.stringify(cfg, null, 2))

        xp.sendMessage(chat.id, { text: `${cmd} berhasil di-${input ? 'aktifkan' : 'nonaktifkan'}` }, { quoted: m })
      } catch (e) {
        err(`error pada ${cmd}`, e)
        call(xp, e, m, cmd)
      }
    }
  })

  ev.on({
    name: 'auto stiker',
    cmd: ['autos', 'autostc', 'autostiker'],
    tags: 'Owner Menu',
    desc: 'mode auto buat stiker',
    owner: !0,
    premium: !1,
    prefix: !0,
    money: 1,
    exp: 0.1,

    run: async (xp, m, {
      args,
      chat,
      cmd,
      prefix
    }) => {
      try {
        const arg = args?.[0]?.toLowerCase(),
              cfg = JSON.parse(fs.readFileSync(config, 'utf-8')),
              input = arg === 'on',
              md = global.autoStc ? 'on' : 'off'

        if (!['on', 'off'].includes(arg)) return xp.sendMessage(chat.id, { text: `gunakan: ${prefix}${cmd} on/off\n\n${cmd}: ${md}` }, { quoted: m })

        cfg.ownerSetting.autoStiker = input
        fs.writeFileSync(config, JSON.stringify(cfg, null, 2))

        xp.sendMessage(chat.id, { text: `${cmd} berhasil di-${input ? 'aktifkan' : 'nonaktifkan'}` }, { quoted: m })
      } catch (e) {
        err(`error pada ${cmd}`, e)
        call(xp, e, m, cmd)
      }
    }
  })

  ev.on({
    name: 'auto text random',
    cmd: ['modeyapping', 'autorandomtxt', 'autorandomtext', 'autotextrandom'],
    tags: 'Owner Menu',
    desc: 'mode bot yapping',
    owner: !0,
    premium: !1,
    prefix: !0,
    money: 1,
    exp: 0.1,

    run: async (xp, m, {
      args,
      chat,
      cmd,
      prefix
    }) => {
      try {
        const arg = args?.[0]?.toLowerCase(),
              cfg = JSON.parse(fs.readFileSync(config, 'utf-8')),
              input = arg === 'on',
              md = global.autoTxt ? 'on' : 'off'

        if (!['on', 'off'].includes(arg)) return xp.sendMessage(chat.id, { text: `gunakan: ${prefix}${cmd} on/off\n\n${cmd}: ${md}` }, { quoted: m })

        cfg.botSetting.autoRandomTxt = input
        fs.writeFileSync(config, JSON.stringify(cfg, null, 2))

        xp.sendMessage(chat.id, { text: `${cmd} berhasil di-${input ? 'aktifkan' : 'nonaktifkan'}` }, { quoted: m })
      } catch (e) {
        err(`error pada ${cmd}`, e)
        call(xp, e, m, cmd)
      }
    }
  })

  ev.on({
    name: 'backup',
    cmd: ['backup'],
    tags: 'Owner Menu',
    desc: 'backup sc',
    owner: !0,
    premium: !1,
    prefix: !0,
    money: 1,
    exp: 0.1,

    run: async (xp, m, {
      chat,
      cmd
    }) => {
      try {
        const name = global.botName.replace(/\s+/g, '_'),
              vers = pkg.version.replace(/\s+/g, '.'),
              zipName = `${name}-${vers}.zip`

        if (!fs.existsSync(temp)) fs.mkdirSync(temp, { recursive: !0 })

        const p = path.join(temp, zipName),
              zip = new AdmZip(),
              file = [
                'cmd',
                'connect',
                'system',
                'index.js',
                'package.json',
                'README.md',
                'gitignore.txt',
                'LICENSE.txt'
              ]

        for (const item of file) {
          const full = path.join(dirname, '../../', item)
          if (!fs.existsSync(full)) continue
          const dir = fs.lstatSync(full).isDirectory()
          dir
            ? zip.addLocalFolder(
                full,
                item,
                item === 'connect' ? p => !p.includes('session') : void 0
              )
            : zip.addLocalFile(full)
        }

        zip.writeZip(p)

        await xp.sendMessage(chat.id, {
          document: fs.readFileSync(p),
          mimetype: 'application/zip',
          fileName: zipName,
          caption: `${cmd} berhasil dibuat.\nNama file: ${zipName}`
        }, m && m.key ? { quoted: m } : {})

        setTimeout(() => {
          if (fs.existsSync(p)) fs.unlinkSync(p)
        }, 5e3)
      } catch (e) {
        err(`error pada ${cmd}`, e)
        call(xp, e, m, cmd)
      }
    }
  })

  ev.on({
    name: 'ban chat',
    cmd: ['ban', 'banchat'],
    tags: 'Owner Menu',
    desc: 'banned pengguna',
    owner: !0,
    mod: !0,
    premium: !1,
    prefix: !0,
    money: 1,
    exp: 0.1,

    run: async (xp, m, {
      args,
      chat,
      cmd
    }) => {
      try {
        const nomor = global.number(args.join(' ')) + '@s.whatsapp.net',
              target = chat.quoted.id?.[0] || nomor,
              usr = get.db(target)

        if (!target || !usr) return xp.sendMessage(chat.id, { text: !target ? 'reply/tag atau input nomor' : 'nomor belum terdaftar' }, { quoted: m })

        const opsi = !!usr?.ban

        if ((target && opsi)) return xp.sendMessage(chat.id, { text: 'nomor sudah diban' }, { quoted: m })

        usr.ban = !0
        save.db()

        await xp.sendMessage(chat.id, { text: `${trimSender(target)} diban`, mentions: [target.includes('@s.whatsapp.net') ? target : target + '@s.whatsapp.net'] }, { quoted: m })
      } catch (e) {
        err(`error pada ${cmd}`, e)
        call(xp, e, m, cmd)
      }
    }
  })

  ev.on({
    name: 'ban grup',
    cmd: ['bangc', 'bangrup'],
    tags: 'Owner Menu',
    desc: 'memblokir grup',
    owner: !0,
    mod: !0,
    premium: !1,
    prefix: !0,
    money: 1,
    exp: 0.1,

    run: async (xp, m, {
      chat,
      cmd,
      prefix
    }) => {
      try {
        const gc = get.gc(chat.id)

        if (!chat.group || !gc || (chat.id && !!gc?.ban)) return xp.sendMessage(chat.id, { text: !chat.group ? 'perintah ini hanya bisa digunakan digrup' : !gc ? `grup ini belum terdaftar ketik ${prefix}daftargc` : 'grup ini sudah diban' }, { quoted: m })

        gc.ban = !0
        save.gc()

        await xp.sendMessage(chat.id, { react: { text: '✅', key: m.key } })
      } catch (e) {
        err(`error pada ${cmd}`, e)
        call(xp, e, m, cmd)
      }
    }
  })

  ev.on({
    name: 'clear chat',
    cmd: ['clearchat', 'clearchatall'],
    tags: 'Owner Menu',
    desc: 'membersihkan hystory chat whatsapp',
    owner: !0,
    mod: !0,
    premium: !1,
    prefix: !0,
    money: 1,
    exp: 0.1,

    run: async (xp, m, {
      chat,
      cmd,
      text
    }) => {
      try {
        const sleep = ms => new Promise(r => setTimeout(r, ms)),
              input = text?.replace(/\D/g, ''),
              target = input ? `${input}@s.whatsapp.net` : null

        let groups = []

        try {
          const fetchGroup = await xp.groupFetchAllParticipating()

          groups = Object.keys(fetchGroup || {})
        } catch {
          groups = [...groupCache.keys()].filter(v => v.endsWith('@g.us'))
        }

        if (target) {
          await xp.chatModify({
            delete: !0,
            lastMessages: [{
              key: m.key,
              messageTimestamp: m.messageTimestamp
            }]
          }, target)

          return xp.sendMessage(chat.id, { text: `berhasil membersihkan chat private\n${target}` }, { quoted: m })
        }

        if (!groups.length || groups.length < 1) return xp.sendMessage(chat.id, { text: 'tidak ada grup yang ditemukan' }, { quoted: m })

        await xp.sendMessage(chat.id, { text: `ditemukan ${groups.length} grup, memulai pembersihan chat` }, { quoted: m })

        for (const jid of groups) {
          await xp.chatModify({
            delete: !0,
            lastMessages: [{
              key: m.key,
              messageTimestamp: m.messageTimestamp
            }]
          }, jid)

          await sleep(3e3)
        }

        await xp.sendMessage(chat.id, { text: 'semua chat grup berhasil dibersihkan' }, { quoted: m })
      } catch (e) {
        err(`error pada ${cmd}`, e)
        call(xp, e, m, cmd)
      }
    }
  })

  ev.on({
    name: 'clear tmp',
    cmd: ['cleartmp', 'cleartemp'],
    tags: 'Owner Menu',
    desc: 'membersihkan tempat sampah',
    owner: !0,
    premium: !1,
    prefix: !0,
    money: 1,
    exp: 0.1,

    run: async (xp, m, {
      chat,
      cmd
    }) => {
      try {
        const tmpdir = path.join(dirname, '../../temp')

        if (!fs.existsSync(tmpdir)) return xp.sendMessage(chat.id, { text: 'file temp tidak ditemukan' }, { quoted: m })

        const file = fs.readdirSync(tmpdir)
        return !file.length ? xp.sendMessage(chat.id, { text: 'sampah sudah bersih' }, { quoted: m }) : (file.forEach(f => fs.rmSync(path.join(tmpdir, f), { recursive: !0, force: !0 })), await xp.sendMessage(chat.id, { text: 'temp berhasil dibersihkan' }, { quoted: m }))
      } catch (e) {
        err(`error pada ${cmd}`, e)
        call(xp, e, m, cmd)
      }
    }
  })

  ev.on({
    name: 'del moderator',
    cmd: ['delmod', 'delmoderator'],
    tags: 'Owner Menu',
    desc: 'menghapus moderator',
    owner: !0,
    premium: !1,
    prefix: !0,
    money: 1,
    exp: 0.1,

    run: async (xp, m, {
      args,
      chat,
      cmd,
      prefix
    }) => {
      try {
        const botNum = args?.join(' ').replace(/\D/g, '') || null,
              botJid = botNum ? toJid(botNum, xp) : null,
              bot = botJid ? trimSender(botJid) : null

        if (!bot) return xp.sendMessage(chat.id, { text: `Masukkan nomor bot jadibot\nContoh:\n${prefix}${cmd} nomor jadibot` }, { quoted: m })

        if (!Object.hasOwn(global.client || {}, bot)) return xp.sendMessage(chat.id, { text: 'Nomor belum terdaftar jadi bot' }, { quoted: m })

        const cfg = JSON.parse(fs.readFileSync(config, 'utf-8')),
              moderator = cfg.ownerSetting.moderator ||= {}

        if (!moderator[bot]) return xp.sendMessage(chat.id, { text: 'Bot belum memiliki moderator' }, { quoted: m })

        const mod = moderator[bot]

        delete moderator[bot]

        fs.writeFileSync(config, JSON.stringify(cfg, null, 2), 'utf-8')

        await xp.sendMessage(chat.id, { text: `Moderator berhasil dihapus\nBot: @${bot}\nModerator sebelumnya: @${mod}`, mentions: [`${bot}@s.whatsapp.net`, `${mod}@s.whatsapp.net`] }, { quoted: m })
      } catch (e) {
        err(`error pada ${cmd}`, e)
        call(xp, e, m, cmd)
      }
    }
  })

  ev.on({
    name: 'del owner',
    cmd: ['delowner'],
    tags: 'Owner Menu',
    desc: 'menghapus nomor owner',
    owner: !0,
    premium: !1,
    prefix: !0,
    money: 1,
    exp: 0.1,

    run: async (xp, m, {
      args,
      chat,
      cmd
    }) => {
      try {
        const q = chat.quoted.id?.[0],
              raw = args?.length ? args.join(' ') : null,
              num = raw ? global.number(raw) : null,
              trgRaw = toJid(xp, q || num)

        if (!trgRaw) return xp.sendMessage(chat.id, { text: 'reply/tag/masukan nomor nya' }, { quoted: m })

        const cfg = JSON.parse(fs.readFileSync(config, 'utf-8')),
              list = cfg.ownerSetting?.ownerNumber || [],
              index = list.indexOf(trimSender(trgRaw))

        if (index < 0) return xp.sendMessage(chat.id, { text: 'nomor tidak terdaftar' }, { quoted: m })

        list.splice(index, 1)
        fs.writeFileSync(config, JSON.stringify(cfg, null, 2), 'utf-8')
        await xp.sendMessage(chat.id, { text: `@${trimSender(trgRaw)} berhasil dihapus`, mentions: [trgRaw.includes('@s.whatsapp.net') ? trgRaw : trgRaw + '@s.whatsapp.net'] }, { quoted: m })
      } catch (e) {
        err(`error pada ${cmd}`, e)
        call(xp, e, m, cmd)
      }
    }
  })

  ev.on({
    name: 'del uang',
    cmd: ['deluang'],
    tags: 'Owner Menu',
    desc: 'menghapus uang pengguna',
    owner: !0,
    mod: !0,
    premium: !1,
    prefix: !0,
    money: 1,
    exp: 0.1,

    run: async (xp, m, {
      args,
      chat,
      cmd,
      prefix
    }) => {
      try {
        const quoted = chat.quoted.id?.[0],
              raw = args.slice(1).join(' ') || null,
              num = raw ? global.number(raw) + '@s.whatsapp.net' : null,
              target = quoted || num,
              nominal = Number(args[0]),
              usrdb = target ? get.db(target) : null

        if (!target || !nominal || !usrdb) return xp.sendMessage(chat.id, { text: !target ? 'reply/tag/masukan nomor nya' : !nominal ? `nominal tidak valid\ncontoh: ${prefix}${cmd} ${1e4} 62xxxxx` : 'pengguna belum terdaftar' }, { quoted: m })

        if (usrdb.moneyDb?.money >= nominal)
          usrdb.moneyDb.money -= nominal
        else
          usrdb.moneyDb.moneyInBank -= nominal

        save.db()

        await xp.sendMessage(chat.id, { text: `Rp ${nominal.toLocaleString('id-ID')} berhasil disita` }, { quoted: m })
      } catch (e) {
        err(`error pada ${cmd}`, e)
        call(xp, e, m, cmd)
      }
    }
  })

  ev.on({
    name: 'del white list',
    cmd: ['delwhitelist', 'delprem'],
    tags: 'Owner Menu',
    desc: 'menghapus pengguna premium',
    owner: !0,
    premium: !1,
    prefix: !0,
    money: 1,
    exp: 0.1,

    run: async (xp, m, {
      args,
      chat,
      cmd
    }) => {
      try {
        const usr = chat.quoted.id?.[0],
              raw = args && args[0] ? args[0] : null,
              num = raw ? global.number(raw) + '@s.whatsapp.net' : null,
              target = usr || num

        if (!target) return xp.sendMessage(chat.id, { text: 'reply/tag/masukan nomor nya' }, { quoted: m })

        const usrdb = get.db(target)

        if (!usrdb || !usrdb?.prem?.status) return await xp.sendMessage(chat.id, { text: !usrdb ? 'pengguna belum terdaftar' : 'target bukan pengguna premium' }, { quoted: m })

        usrdb.prem.status = !1
        usrdb.prem.start = null
        save.db()

        await xp.sendMessage(chat.id, { text: `berhasil menghapus status premium dari @${trimSender(target)}`, mentions: [target] }, { quoted: m })
      } catch (e) {
        err(`error pada ${cmd}`, e)
        call(xp, e, m, cmd)
      }
    }
  })

  ev.on({
    name: 'eval',
    cmd: ['=>', '>', '~>'],
    tags: 'Owner Menu',
    desc: 'Mengeksekusi kode JavaScript secara langsung',
    owner: !0,
    premium: !1,
    prefix: !1,
    money: 1,
    exp: 0.1,

    run: async (xp, m, {
      chat,
      cmd,
      text
    }) => {
      try {
        const code = text.slice(cmd.length).trim()

        if (!code) return xp.sendMessage(chat.id, { text: `isi ${cmd} yang akan dijalankan` }, { quoted: m })

        let result

        if (cmd === '~>') {
          let logs = [], ori = log

          log = (...v) =>
            logs.push(v.map(x => typeof x === 'object' ? JSON.stringify(x, null, 2) : String(x)).join(' '))

          result = await eval(`(async()=>{${code}})()`)

          log = ori

          return xp.sendMessage( chat.id, { text:
                logs.join('\n') ||
                (result !== undefined ? typeof result === 'object' ? JSON.stringify(result, null, 2) : String(result) : 'code berhasil dijalankan tanpa output') }, { quoted: m })
        }

        if (cmd === '=>') {
          const AsyncFunction = Object.getPrototypeOf(async function() {}).constructor,
                lines = code.split('\n').map(v => v.trim()).filter(Boolean),
                last = lines.at(-1) || ''

          let ret = 'undefined'

          if (/^(const|let|var)\s+/.test(last)) {
            const match = last.match(/^(?:const|let|var)\s+(.+?)\s*=/)

            if (match) {
              const name = match[1].trim()

              ret =
                /^\{.*\}$/.test(name)
                  ? `({ ${name.slice(1, -1).trim()} })`
                : /^\[.*\]$/.test(name)
                  ? `[${name.slice(1, -1).trim()}]`
                : `(typeof ${name} !== 'undefined' ? ${name} : undefined)`
            }
          } else {
            ret = `(${last})`
            lines.pop()
          }

          const fn = new AsyncFunction(`
            ${lines.join('\n')}
            return ${ret}
          `)

          result = await fn()
        }

        else
          result = await eval(`(async()=>{return ${code}})()`)

        await xp.sendMessage(chat.id, { text:
              result !== undefined ? typeof result === 'object' ? JSON.stringify(result, null, 2) : String(result) : 'code berhasil dijalankan tanpa output' }, { quoted: m })

      } catch (e) {
        await xp.sendMessage(chat.id, { text: e?.stack || String(e) }, { quoted: m })
      }
    }
  })

  ev.on({
    name: 'isi bank',
    cmd: ['isibank','addbank'],
    tags: 'Owner Menu',
    desc: 'isi saldo bank',
    owner: !0,
    premium: !1,
    prefix: !0,
    money: 1,
    exp: 0.1,

    run: async (xp, m, {
      args,
      chat,
      cmd,
      prefix
    }) => {
      try {
        const num = parseInt(args),
              bank = path.join(dirname,'../../system/db/bank.json')

        if (!args || isNaN(num)) return xp.sendMessage(chat.id,{ text: `nominal tidak valid\ncontoh: ${prefix}${cmd} 10000` },{ quoted: m })

        const saldoBank = JSON.parse(fs.readFileSync(bank,'utf-8')),
              saldoLama = saldoBank.key?.saldo || 0,
              saldoBaru = saldoLama + num

        saldoBank.key.saldo = saldoBaru

        fs.writeFileSync(bank, JSON.stringify(saldoBank,null,2))

        await xp.sendMessage(chat.id, { text: `Saldo bank ditambah: Rp ${num.toLocaleString('id-ID')}\nTotal: Rp ${saldoBaru.toLocaleString('id-ID')}` }, { quoted: m })
      } catch (e) {
        err(`error pada ${cmd}`, e)
        call(xp, e, m, cmd)
      }
    }
  })

  ev.on({
    name: 'jadi bot',
    cmd: ['jadibot'],
    tags: 'Owner Menu',
    desc: 'membuat usr jadi bot',
    owner: !1,
    premium: !0,
    prefix: !0,
    money: 1,
    exp: 0.1,

    run: async (xp, m, {
      chat,
      cmd
    }) => {
      try {
        if (!get.db(chat.sender)) return xp.sendMessage(chat.id, { text: 'kamu belum terdaftar, ulangi' }, { quoted: m })

        await loadMessage(xp, m)
        let txt = `Cara memasang bot/menjadi bot\n\n`
            txt += `1. Pertama salin code pairing/otp nya\n`
            txt += `2. Klik notifikasi yang muncul pada whatsapp anda lalu masukan code tadi\n\n`
            txt += `Jika notifikasi tidak muncul ikuti cara ini:\n\n`
            txt += '1. Salin code Pairing/Otp\n'
            txt += '2. Klik titik 3 dikanan atas pada menu whatsapp\n'
            txt += '3. Lalu tautkan perangkat\n'
            txt += '4. Klik tautkan dengan nomor telepon\n'
            txt += '5. Masukan code Pairing/Otp nya\n\n'
            txt += `jika kedua cara ini masih tidak berhasil cobalah hubungi owner dengan mengetik .owner`

        const nomor = trimSender(chat.sender)

        await jadiBot(xp, nomor, m, txt)
      } catch (e) {
        err(`error pada ${cmd}`, e)
        call(xp, e, m, cmd)
      }
    }
  })

  ev.on({
    name: 'list ban',
    cmd: ['listban', 'banlist'],
    tags: 'Owner Menu',
    desc: 'melihat daftar pengguna yang dibanned',
    owner: !0,
    premium: !1,
    prefix: !0,
    money: 1,
    exp: 0.1,

    run: async (xp, m, {
      chat
    }) => {
      try {
        const banned = Object.keys(db().key).filter(name => db().key[name]?.ban === !0)

        if (!banned.length) return xp.sendMessage(chat.id, { text: 'Tidak ada pengguna yang dibanned' }, { quoted: m })

        const text = banned.slice(0, 10).map((name, i) => `${i + 1}. ${name}`).join('\n')

        await xp.sendMessage(chat.id, {
          text: `*DAFTAR PENGGUNA BANNED*\n\nJumlah pengguna yang dibanned: ${banned.length}\n\n${text}`
        }, { quoted: m })
      } catch (e) {
        err('error pada listban', e)
        call(xp, e, m, 'listban')
      }
    }
  })

  ev.on({
    name: 'list jadi bot',
    cmd: ['listjadibot', 'listbotmode'],
    tags: 'Owner Menu',
    desc: 'melihat list jadibot',
    owner: !0,
    mod: !0,
    premium: !0,
    prefix: !0,
    money: 1,
    exp: 0.1,

    run: async (xp, m, {
      chat,
      cmd
    }) => {
      try {
        const baseDir = './connect',
              dirExists = fs.existsSync(baseDir),
              sessions = dirExists ? fs.readdirSync(baseDir).filter(v => v !== 'session' && v !== 'version' && fs.lstatSync(`${baseDir}/${v}`).isDirectory()) : [],
              clients = Object.keys(global.client || {}),
              all = [...new Set([...sessions, ...clients])]

        if (!all.length || (sessions.length ? !sessions.length : !clients.length)) return xp.sendMessage(chat.id, { text: 'tidak ada bot aktif' }, { quoted: m })

        let teks = '*LIST JADIBOT*\n\n'

        for (const id of all) {
          const jid = `${id}`,
                isClient = clients.includes(id),
                isSessi = sessions.includes(id)

          teks += `• ${jid}\n`
          teks += `  - client : ${isClient ? 'aktif' : 'tidak aktif'}\n`
          teks += `  - session : ${isSessi ? 'ada' : 'tidak ada'}\n\n`
        }

        await xp.sendMessage(chat.id, { text: teks.trim() }, { quoted: m })
      } catch (e) {
        err(`error pada ${cmd}`, e)
        call(xp, e, m, cmd)
      }
    }
  })

  ev.on({
    name: 'list premium',
    cmd: ['listprem', 'listpremium', 'lsprem'],
    tags: 'Owner Menu',
    desc: 'list pengguna premium',
    owner: !0,
    premium: !0,
    prefix: !0,
    money: 1,
    exp: 0.1,

    run: async (xp, m, {
      chat,
      cmd
    }) => {
      try {
        const users = Object.entries(db()?.key || {})
          .filter(([_, v]) => v?.prem?.status === !0)

        if (!users.length) return xp.sendMessage(chat.id, { text: 'tidak ada pengguna premium' }, { quoted: m })

        let txt = `*LIST PREMIUM*\n\n`

        users.forEach(([name, data], i) => {
          txt += `${i + 1}. ${name}\n`
          txt += `      ${btn} jid : ${data.jid}\n`
          txt += `      ${btn} premium : ${data.prem.status}\n`
          txt += `      ${btn} sejak : ${data.prem.start}\n\n`
        })

        xp.sendMessage(chat.id, { text: txt.trim() }, { quoted: m })
      } catch (e) {
        err(`error pada ${cmd}`, e)
        call(xp, e, m, cmd)
      }
    }
  })

  ev.on({
    name: 'mode',
    cmd: ['mode'],
    tags: 'Owner Menu',
    desc: 'setting mode group/private',
    owner: !0,
    premium: !1,
    prefix: !0,
    money: 1,
    exp: 0.1,

    run: async (xp, m, {
      args,
      chat,
      cmd,
      prefix
    }) => {
      try {
        const arg = args[0]?.toLowerCase(),
              cfg = JSON.parse(fs.readFileSync(config, 'utf-8')),
              input = arg === 'group',
              md = global.isGroup ? 'group' : 'private'

        if (!['private', 'group'].includes(arg)) return xp.sendMessage(chat.id, { text: `gunakan: ${prefix}${cmd} group/private\n\n${cmd}: ${md}` }, { quoted: m })

        cfg.botSetting.isGroup = input
        fs.writeFileSync(config, JSON.stringify(cfg, null, 2))

        xp.sendMessage(chat.id, { text: `${cmd} berhasil diganti ${input ? 'ke group' : 'ke private'}` }, { quoted: m })
      } catch (e) {
        err(`error pada ${cmd}`, e)
        call(xp, e, m, cmd)
      }
    }
  })

  ev.on({
    name: 'unban',
    cmd: ['unban'],
    tags: 'Owner Menu',
    desc: 'menghapus status ban pada pengguna',
    owner: !0,
    mod: !0,
    premium: !1,
    prefix: !0,
    money: 1,
    exp: 0.1,

    run: async (xp, m, {
      args,
      chat,
      cmd
    }) => {
      try {
        const nomor = global.number(args.join(' ')) + '@s.whatsapp.net',
              target = chat.quoted.id?.[0] || nomor,
              usr = get.db(target)

        if (!target || !usr) return xp.sendMessage(chat.id, { text: !target ? 'reply/tag atau input nomor' : 'nomor belum terdaftar' }, { quoted: m })

        const opsi = !!usr?.ban

        if ((target && !opsi)) return xp.sendMessage(chat.id, { text: 'nomor tidak diban' }, { quoted: m })

        usr.ban = !1
        save.db()
        await xp.sendMessage(chat.id, { text: `${trimSender(target)} diunban` }, { quoted: m })
      } catch (e) {
        err(`error pada ${cmd}`, e)
        call(xp, e, m, cmd)
      }
    }
  })

  ev.on({
    name: 'unban gc',
    cmd: ['unbangc', 'unbangrup'],
    tags: 'Owner Menu',
    desc: 'membuka ban grup',
    owner: !0,
    mod: !0,
    premium: !1,
    prefix: !0,
    money: 1,
    exp: 0.1,

    run: async (xp, m, {
      chat,
      cmd,
      prefix
    }) => {
      try {
        const gc = get.gc(chat.id)

        if (!chat.group || !gc || !gc?.ban) return xp.sendMessage(chat.id, { text: !chat.group ? 'perintah ini hanya bisa digunakan digrup' : !gc ? `grup ini belum terdaftar ketik ${prefix}daftargc untuk mendaftar`: 'grup ini tidak diban' }, { quoted: m })

        gc.ban = !1

        save.gc()
        xp.sendMessage(chat.id, { react: { text: '✅', key: m.key } })
      } catch (e) {
        err(`error pada ${cmd}`, e)
        call(xp, e, m, cmd)
      }
    }
  })

  ev.on({
    name: 'update',
    cmd: ['update', 'sysup', 'sysupdate'],
    tags: 'Owner Menu',
    desc: `update fitur ${botName}`,
    owner: !0,
    premium: !1,
    prefix: !0,
    money: 1,
    exp: 0.1,
  
    run: async (xp, m, {
      args,
      chat,
      cmd,
      prefix
    }) => {
      try {
        const arg = args.join(' ').trim()

        if (!arg) return xp.sendMessage(chat.id, { text: `contoh penggunaan:\n${prefix}${cmd} info.js` }, { quoted: m })

        if (cmd === 'update') {
          const file = arg.replace(/^\/+/, ''),
                url = `https://raw.githubusercontent.com/Dabilines/Dabi-Ai/main/cmd/command/${file}`,
                res = await fetch(url)

          if (!res.ok) return xp.sendMessage(chat.id, { text: `${file} tidak ditemukan` }, { quoted: m })

          const code = await res.text(),
                target = path.join(process.cwd(), 'cmd', 'command', file)

          await new Promise((resolve, reject) => {
            fs.writeFile(target, code, err => {
              if (err) reject(err)
              else resolve()
            })
          })

          return xp.sendMessage(chat.id, { text: `berhasil update ${file}` }, { quoted: m })
        }

        if (cmd === 'sysup' || cmd === 'sysupdate') return xp.sendMessage(chat.id, { text: 'update system masih dalam pengembangan' }, { quoted: m })
      } catch (e) {
        err(`error pada ${cmd}`, e)
        call(xp, e, m, cmd)
      }
    }
  })

  ev.on({
    name: 'public',
    cmd: ['public'],
    tags: 'Owner Menu',
    desc: 'pengaturan bot mode',
    owner: !0,
    premium: !1,
    prefix: !0,
    money: 1,
    exp: 0.1,

    run: async (xp, m, {
      args,
      chat,
      cmd,
      prefix
    }) => {
      try {
        const arg = args[0]?.toLowerCase(),
              cfg = JSON.parse(fs.readFileSync(config, 'utf-8')),
              input = arg === 'on',
              valid = ['on', 'off'].includes(arg)

        if (!valid || input === !!cfg?.ownerSetting?.public) return xp.sendMessage(chat.id, { text: !valid ? `gunakan: ${prefix}${cmd} on/off\n\nstatus: ${global.public ? 'Aktif' : 'Tidak Aktif'}` : `${cmd} sudah ${input ? 'Aktif' : 'Tidak Aktif'}` }, { quoted: m })

        cfg.ownerSetting.public = input
        fs.writeFileSync(config, JSON.stringify(cfg, null, 2))

        xp.sendMessage(chat.id, { text: `${cmd} ${input ? 'diaktifkan' : 'dimatikan'}` }, { quoted: m })
      } catch (e) {
        err(`error pada ${cmd}`, e)
        call(xp, e, m, cmd)
      }
    }
  })

  ev.on({
    name: 'setpp',
    cmd: ['setpp', 'setppbot'],
    tags: 'Owner Menu',
    desc: `mengganti pp ${botName}`,
    owner: !0,
    mod: !0,
    premium: !1,
    prefix: !0,
    money: 1,
    exp: 0.1,

    run: async (xp, m, {
      chat,
      cmd,
      prefix
    }) => {
      try {
        const q = m.message?.extendedTextMessage?.contextInfo?.quotedMessage,
              img = q?.imageMessage || m.message?.imageMessage

        if (!img) return xp.sendMessage(chat.id, { text: `reply/kirim gambar dengan caption: ${prefix}${cmd}` }, { quoted: m })

        const media = await downloadMedia(xp, cmd, m, q)

        if (!media) {
          addErr(cmd)
          return xp.sendMessage(chat.id, { text: 'gagal mengunduh mendia ulangi, jika masih sama media rusak' }, { quoted: m })
        }

        await xp.setProfilePicture(xp?.user?.id?.replace(/:\d+(?=@)/, ''), media)
        await xp.sendMessage(chat.id, { text: `foto profile ${botName} berhasil diubah` }, { quoted: m })
      } catch (e) {
        err(`error pada ${cmd}`, e)
        call(xp, e, m, cmd)
      }
    }
  })

  ev.on({
    name: 'shell',
    cmd: ['$', 'sh'],
    tags: 'Owner Menu',
    desc: 'menjalankan perintah shell',
    owner: !0,
    premium: !1,
    prefix: !1,
    money: 1,
    exp: 0.1,

    run: async (xp, m, {
      args,
      chat,
      cmd
    }) => {
      try {
        const cmd = args.join(' ')

        return !args.length ? xp.sendMessage(chat.id, { text: 'masukan perintah shell' }, { quoted: m }) : exec(cmd, (e, out, err) => {
              const text = e ? e.message : err ? err : out || '✅'
              xp.sendMessage(chat.id, { text: text.trim() }, { quoted: m })
            })
      } catch (e) {
        err(`error pada ${cmd}`, e)
        call(xp, e, m, cmd)
      }
    }
  })

  ev.on({
    name: 'stop jadibot',
    cmd: ['stopjadibot', 'hapusbotmode', 'rbotmode'],
    tags: 'Owner Menu',
    desc: 'menghapus mode bot',
    owner: !1,
    premium: !1,
    prefix: !0,
    money: 1,
    exp: 0.1,

    run: async (xp, m, {
      args,
      chat,
      cmd
    }) => {
      try {
        const user = chat.quoted.id?.[0],
              raw = args && args[0] ? args[0] : null,
              num = raw ? global.number(raw) : null,
              target = user || num || chat.sender

        const usr = get.db(target)

        if (!usr) return

        const id = trimSender(usr?.jid),
              sessi = `./connect/${id}`

        if (!global.client[id] || !fs.existsSync(sessi)) return xp.sendMessage(chat.id, { text: 'kamu tidak sedang jadi bot' }, { quoted: m })

        await xp.sendMessage(chat.id, { text: 'berhasil berhenti jadi bot\njangan lupa hapus perangkat tertaut di whatsapp anda' }, { quoted: m })

        fs.rmSync(sessi, { recursive: !0, force: !0 })
        delete global.client[id]
      } catch (e) {
        err(`error pada ${cmd}`, e)
        call(xp, e, m, cmd)
      }
    }
  })

  ev.on({
    name: 'type send',
    cmd: ['sendtype', 'typesend'],
    ocrs: ['image', 'priview', 'text'],
    tags: 'Owner Menu',
    desc: 'setting sendtype',
    owner: !0,
    premium: !1,
    prefix: !0,
    money: 1,
    exp: 0.1,

    run: async (xp, m, {
      chat,
      cmd,
      ocrs,
      prefix
    }) => {
      try {
        const cfg = JSON.parse(fs.readFileSync(config, 'utf-8')),
              valid = ['image', 'priview', 'text']

        if (!ocrs) return xp.sendMsg(chat.id, { type: 'text', text: `contoh input\n${prefix}${cmd} image\n${prefix}${cmd} priview\n${prefix}${cmd} text` }, m)

        if ((ocrs === 'image' || ocrs === 'priview' || ocrs === 'text') && cfg?.botSetting?.sendType) {
          cfg.botSetting.sendType = ocrs

          fs.writeFileSync(
            config,
            JSON.stringify(cfg, null, 2)
          )

          await xp.sendMsg(chat.id, { type: 'text', text: `${cmd} berhasil diset ke ${ocrs}` }, m)
        } else if (!valid.includes(ocrs)) {
          return xp.sendMsg(chat.id, { type: 'text', text: `type tidak valid\npilihan: ${valid.join(', ')}` }, m)
        }
      } catch (e) {
        err(`error pada ${cmd}`, e)
        call(xp, e, m, cmd)
      }
    }
  })
}