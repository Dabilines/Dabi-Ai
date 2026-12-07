import fetch from 'node-fetch'
import c from 'chalk'
import { generateWAMessageContent, getContentType } from 'baileys'
import { convertToOpus, generateWaveform } from '../system/ffmpeg.js'
import { role } from '../system/db/data.js'

const fetchData = async (url, type = 'json', options = {}) => {
  const res = await fetch(url, options)
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`)
  return type === 'buffer' ? Buffer.from(await res.arrayBuffer()) : res.json()
}

async function getChat(m) {
  try {
    const stanzaId = m.message?.extendedTextMessage?.contextInfo?.stanzaId || m.msg?.extendedTextMessage?.contextInfo?.stanzaId,
          array = global.store?.msg?.[m.key.remoteJid]?.array

    if (!stanzaId || !Array.isArray(array)) return !1

    const index = array.findIndex(v => v.id === stanzaId || v.key?.id === stanzaId)
    if (index < 0) return !1

    const getText = msg => {
      if (!msg) return ''
      msg = msg.message || msg
      return (msg.conversation || msg.extendedTextMessage?.text || msg.imageMessage?.caption || msg.videoMessage?.caption || msg.documentMessage?.caption || '').trim()
    },
    getTime = () => global.time.timeIndo('Asia/Jakarta', 'HH.mm'),
    bot = array[index],
    botText = getText(bot.msg),
    user = array[index - 1],
    userText = user ? getText(user.msg) : '',
    currentText = getText(m.message || m.msg)

    if (!botText || !currentText) return !1

    const history = []

    if (userText) history.push(`[${getTime()}] ${user.pushName || user.name || m.pushName || 'Pengguna'}: ${userText}`)

    history.push(`[${getTime()}] ${botName}: ${botText}`)
    history.push(`[${getTime()}] ${m.pushName || 'Pengguna'}: ${currentText}`)

    return history.join('\n')
  } catch (e) {
    saveErr(e, 'getChat')
    return !1
  }
}

async function vn(xp, audio, m) {
  try {
    const chat = global.chat(m),
          buff = await convertToOpus(audio),
          config = { audio: buff, mimetype: 'audio/ogg; codecs=opus', ptt: !0 },
          messageContent = await generateWAMessageContent(config, { upload: xp.waUploadToServer }),
          type = getContentType(messageContent)

    if (m) messageContent[type].contextInfo = {
      stanzaId: m.key.id,
      participant: m.key.participant || m.key.remoteJid,
      quotedMessage: m.message
    }

    messageContent[type].waveform = await generateWaveform(buff)
    return await xp.relayMessage(chat.id, messageContent, {})
  } catch (e) {
    err('error pasa vn', e)
    throw e
  }
}

async function bell(txt, m, xp, pitch = 0, speed = 1) {
  const chat = global.chat(m),
        name = m?.pushName || chat.sender || 'tidak diketahui',
        role = get.db(chat.sender)?.ai?.role || 'gak kenal',
        history = await getChat(m),
        data = {
          text: history ? `${txt}\n\nKONTEKS PERCAKAPAN SEBELUMNYA:\n${history}\n\nGunakan konteks tersebut sebagai ingatan percakapan. Langsung jawab pesan terbaru pengguna secara alami. Jangan mengulang atau merangkum histori.` : txt,
          id: chat.sender,
          fullainame: botFullName,
          nickainame: botName,
          senderName: name,
          ownerName,
          date: global.time.timeIndo("Asia/Jakarta", "HH:mm:ss DD-MM-YYYY"),
          role: role,
          msgtype: 'text',
          custom_profile: logic.replace(/@botName|@ownerName/gi, match => match.toLowerCase() === '@botname' ? botName : ownerName),
          commands: [
            {
              description: 'Jika perlu direspon dengan suara',
              output: {
                cmd: ['voice'],
                msg: `Pesan di sini. Gunakan gaya bicara <nickainame> yang menarik dan realistis, lengkap dengan tanda baca yang tepat agar terdengar hidup saat diucapkan.`
              }
            },
            {
              description: 'Jika pesan adalah permintaan untuk menampilkan menu (maka jawab lah dengan mengatakan ini menu nya!)',
              output: { 
                cmd: ['menu']
              }
            },
            {
              description: 'Jika pesan adalah perintah untuk membuka/menutup group',
              output: {
                cmd: ['opengroup', 'closegroup']
              }
            },
            {
              description: 'Jika pesan adalah permintaan untuk membuat stiker atau mengubah sebuah gambar menjadi stiker. (Abaikan isi konten pada gambar!)',
              output: {
                cmd: ['stiker']
              }
            },
            {
              description: 'Jika pesan adalah permintaan untuk membuat stiker to image atau mengubah sebuah sticker menjadi gambar. (Abaikan isi konten pada sticker!)',
              output: {
                cmd: ['toimg']
              }
            },
            {
              description: 'Jika pesan adalah permintaan untuk mengecek api, maka respon dengan cmd: cekkey!',
              output: {
                cmd: ['cekkey']
              }
            },
            {
              description: 'Jika pesan adalah permintaan untuk mengedit image atau gambar, maka respon dengan cmd: i2i dan hanya untuk cmd ini msg: permintaan dari pengguna.',
              output: {
                cmd: ['i2i'],
                msg: `Pesan di sini tambahkan detail untuk promt atau permintaan dengan tanda baca dan abaikan <nickainame>`
              }
            },
            {
              description: 'Jika pesan adalah meminta pap atau meminta foto kamu',
              output: {
                cmd: 'lora',
                msg: 'isi teks prompt yang menggambarkan tentang kamu, prompt yang menghasilkan gambar seolah-olah kamu itu sedang selfie ((tulis prompt dalam bahasa inggris, wajib menggunakan bahasa inggris!!))'
              },
            },
            {
              description: 'Jika pesan adalah permintaan untuk meminta kamu bergabung dengan grup/gc, kamu harus menerimanya.',
              output: {
                cmd: ['join', 'masuk'],
                msg: 'isi dengan link grup yang pengguna berikan'
              }
            },
            {
              description: 'Jika pesan adalah permintaan untuk mencari lagu, maka isi msg: judul lagu yang di minta. Hanya judul nya saja, dan cmd selalu play',
              output: {
                cmd: ['play', 'cariin', 'putar', 'cari'],
                msg: 'Pesan di sini tambahkan judul lagu yang di cari'
              }
            },
            {
              description: 'Jika pesan adalah rincian detail tentang error, maka kamu harus menjawab dengan menjelaskan kenapa error tersebut terjadi dan bagaimana cara menyelesaikan nya.',
              output: {
                cmd: ['error', 'err', 'Error', 'e'],
                msg: 'pesan disini jelaskan bagaimana error tersebut bisa terjadi dan bagaimana cara menyelesaikan nya.'
              }
            },
            {
              description: 'Jika pesan adalah permintaan untuk menghdkan atau hd kan gambar. (Abaikan isi konten pada gambar!)',
              output: {
                cmd: ['hd']
              }
            }
          ]
        }

  try {
    const response = await fetchData(`${termai.web}/api/chat/logic-bell?key=${termai.key}`, 'json', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }),
    { status, data: resData } = response || {}

    if (!status) return { error: !0, message: 'API gagal merespon' }

    if (resData?.cmd === 'voice') {
      const audio = await fetchData(`${termai.web}/api/text2speech/elevenlabs?text=${encodeURIComponent(resData?.msg || '')}&voice=${global.aivn || 'bella'}&pitch=${pitch}&speed=${speed}&key=${termai.key}`, 'buffer')

      return audio ? (await vn(xp, audio, m), { cmd: 'voice' }) : { error: !0, message: 'Gagal membuat voice' }
    }

    return { cmd: resData?.cmd, msg: resData?.msg }
  } catch (e) {
    return { error: !0, message: e.message }
  }
}

const signal = async (text, m, xp, ev) => {
  const chat = global.chat(m),
        usrbot = String(chat.sender).replace(/[^0-9]/g, '')

  if (usrbot === m.key?.jadibot || usrbot === m.key?.noBot) return !1

  const replaceTag = (text) => {
    if (!text) return text

    return text.replace(/@(\d{8,15})/g, (match, num) => {
      const jid = num + '@s.whatsapp.net',
            data = db().key || null,
            name = Object.keys(data).find(k => data[k].jid === jid)

      return name || 'pengguna'
    })
  }

  const idBot = xp.user?.id?.split(':')[0] + '@s.whatsapp.net',
        nameAi = global?.botName?.toLowerCase(),
        ctx = m.message?.extendedTextMessage?.contextInfo || m.message?.imageMessage?.contextInfo || {},
        textFix = replaceTag(text),
        txt = textFix?.toLowerCase(),
        call = ctx?.mentionedJid?.includes(idBot) || chat.sender === idBot || ctx?.participant === idBot || (!!nameAi && txt.includes(nameAi)),
        prefix = [].concat(global.prefix).some(p => txt.startsWith(p))

  if (!call || prefix || chat.sender === idBot) return

  if (chat.sender === idBot) return

  const usr = get.db(chat.sender),
        exp = Math.round(0.1 * 10)

  if (!usr?.ai?.bell) return

  usr.ai.chat = ++usr.ai.chat || 1
  usr.exp = (usr.exp || 0) + exp
  role(m)
  save.db()

  const _ai = await bell(txt, m, xp)
  if (!_ai || !ev) return

  const cmd = _ai.cmd?.toLowerCase(),
        cmds = [
          {
            cmd: ['opengroup'],
            q: 'open',
            event: 'open',
            res: !0
          },
          {
            cmd: ['closegroup'],
            q: 'close',
            event: 'close',
            res: !0
          },
          {
            cmd: ['menu'],
            q: 'menu',
            event: 'menu',
            res: !1
          },
          {
            cmd: ['stiker', 'sticker'],
            q: 'stiker',
            event: 'stiker',
            res: !0
          },
          {
            cmd: ['toimg'],
            q: 'toimg',
            event: 'toimg',
            res: !0
          },
          {
            cmd: ['cekkey'],
            q: 'cekkey',
            event: 'cekkey',
            res: !0
          },
          {
            cmd: ['i2i'],
            q: 'i2i',
            event: 'i2i',
            res: !1,
            prompt: !0
          },
          {
            cmd: ['join', 'masuk'],
            q: 'join',
            event: 'join',
            res: !0,
            prompt: !0
          },
          {
            cmd: ['play', 'putar', 'cari', 'cariin'],
            q: 'play',
            event: 'play',
            res: !0,
            prompt: !0
          },
          {
            cmd: ['hd'],
            q: 'hd',
            event: 'hd',
            res: !0,
            prompt: !1
          }
        ],
        ify = cmds.find(r => r.cmd.includes(cmd))

  let res = !1
  if (ify) {
    m.q = ify.q
    const _args = ify.prompt && _ai.msg ? _ai.msg.trim().split(/\s+/) : []
    ev.emit(ify.event, xp, m, { args: _args, chat })
    res = ify.res ?? !1
  } else res = !!_ai.msg

  if (_ai.msg && res) await xp.sendMessage(chat.id, { text: _ai.msg }, { quoted: m })

  return _ai
}

export { vn, signal, bell }