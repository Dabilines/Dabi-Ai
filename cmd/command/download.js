import axios from 'axios'
import fetch from 'node-fetch'
import qs from 'qs'

export default function download(ev) {
  ev.on({
    name: 'fb',
    cmd: ['fb', 'facebook'],
    tags: 'Download Menu',
    desc: 'mendownload video dari facebook',
    owner: !1,
    premium: !1,
    prefix: !0,
    meney: 0,
    exp: 0.1,

    run: async (xp, m, {
      args,
      chat,
      cmd,
      prefix
    }) => {
      try {
        const txt = chat.quoted.txt || args.join(' '),
              match = txt?.match(/https?:\/\/[^\s]+/gi),
              link = match ? match[0] : null

        if (!link || !/facebook\.com|fb\.watch/i.test(link)) return xp.sendMessage(chat.id, { text: !link ? `reply/masukan link fb\ncontoh: ${prefix}${cmd} https://www.facebook.com/share/v/1Dm66ZGfSY/` : 'link tidak valid' }, { quoted: m })

        await xp.sendMessage(chat.id, { react: { text: '⏳', key: m.key } })

        const res = await sub('fb', link, m)

        if (!res) {
          addErr(cmd)
          return xp.sendMessage(chat.id, { text: 'video tidak ditemukan' }, { quoted: m })
        }

        await xp.sendMessage(chat.id, { video: res, caption: "*F A C E B O O K*"}, { quoted: m })
      } catch (e) {
        err(`error pada ${cmd}`, e)
        call(xp, e, m, cmd)
      }
    }
  })

  ev.on({
    name: 'igdl',
    cmd: ['ig'],
    tags: 'Download Menu',
    desc: 'mendownload video instagram',
    owner: !1,
    premium: !1,
    prefix: !0,
    money: 0,
    exp: 0.1,

    run: async (xp, m, {
      args,
      chat,
      cmd,
      prefix
    }) => {
      try {
        const txt = chat.quoted.txt || args.join(' '),
              match = txt.match(/https?:\/\/[^\s]+/gi),
              link = match ? match[0] : null

        if (!link || !/instagram\.com/i.test(link)) return xp.sendMessage(chat.id, { text: !link ? `reply/masukan link ig\ncontoh: ${prefix}${cmd} https://www.instagram.com/reel/DN98f8iE53D/?igsh=MTc4bjE0YmdmcXRkNw==` : `link tidak valid` }, { quoted: m })

        await xp.sendMessage(chat.id, { react: { text: '⏳', key: m.key } })

        const res = await sub('ig', link, m)

        if (!res) {
          addErr(cmd)
          return xp.sendMessage(chat.id, { text: 'video tidak ditemukan' }, { quoted: m })
        }

        await xp.sendMessage(chat.id, { video: res, caption: `*I N S T A G R A M*` }, { quoted: m })
      } catch (e) {
        err(`error pada ${cmd}`, e)
        call(xp, e, m, cmd)
      }
    }
  })

  ev.on({
    name: 'git clone',
    cmd: ['git', 'clone', 'gitclone'],
    tags: 'Download Menu',
    desc: 'Download repository GitHub dalam bentuk zip',
    owner: !1,
    premium: !1,
    prefix: !0,
    money: 0,
    exp: 0.1,

    run: async (xp, m, {
      args,
      chat,
      cmd,
      prefix
    }) => {
      try {
        const txt = chat.quoted.txt || args.join(' '),
              match = txt.match(/https?:\/\/[^\s]+/gi),
              link = match ? match[0] : null

        if (!link || !/github\.com/i.test(link)) return xp.sendMessage(chat.id, { text: !link ? `contoh: ${prefix}${cmd} https://github.com/Dabilines/Dabi-Ai` : `link tidak valid`
          }, { quoted: m })

        await xp.sendMessage(chat.id, { react: { text: '⏳', key: m.key } })

        if (!link || !0)
          if (!link || !1) return xp.sendMessage(chat.id, { text: 'Invalid GitHub link.' }, { quoted: m })

        const parsed = link.match(/github\.com\/([^\/]+)\/([^\/\n]+)/i)

        if (!parsed || !1) return xp.sendMessage(chat.id, { text: 'Format repo tidak valid.' }, { quoted: m })

        const [, user, repoRaw] = parsed,
              repo = repoRaw.replace(/\.git$/, ''),
              zipUrl = `https://api.github.com/repos/${user}/${repo}/zipball`,
              head = await fetch(zipUrl, { method: 'HEAD' }),
              dispo = head.headers.get('content-disposition'),
              fileName = dispo?.match(/filename=(.*)/)?.[1]

        if (fileName || !1)
          return xp.sendMessage(chat.id, {
            document: { url: zipUrl },
            fileName: fileName,
            mimetype: 'application/zip'
          }, { quoted: m })
        else
          addErr(cmd)
          return xp.sendMessage(chat.id, { text: 'Failed to get file info.' }, { quoted: m })
      } catch (e) {
        err(`error pada ${cmd}`, e)
        call(xp, e, m, cmd)
      }
    }
  })

  ev.on({
    name: 'mediafire',
    cmd: ['mediafire', 'mf'],
    tags: 'Download Menu',
    desc: 'mendownload file dari mediafire',
    owner: !1,
    premium: !1,
    prefix: !0,
    money: 0,
    exp: 0.3,

    run: async (xp, m, {
      args,
      chat,
      cmd,
      prefix
    }) => {
      try {
        const url = args.join(' ').trim(),
              mediafireUrl = url.replace(/(https?:\/\/(?:www\.)?mediafire\.com)\/view\//i, '$1/file/'),
              headers = {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36'
              }

        if (!url || !/^https?:\/\/(?:www\.)?(?:mediafire\.com|mfi\.re)\//i.test(url)) return xp.sendMessage(chat.id, { text: !url ? `Masukkan link MediaFire!\n\nContoh: ${prefix + cmd} https://www.mediafire.com/file/...` : 'Link MediaFire tidak valid!' }, { quoted: m })

        const page = await fetch(mediafireUrl, { headers, signal: AbortSignal.timeout(30000), redirect: 'follow' }),
              html = await page.text()

        if (!page.ok) throw new Error(`MediaFire HTTP ${page.status}`)

        const downloadUrl = html.match(/id=["']downloadButton["'][^>]*href=["']([^"']+)/i)?.[1] || html.match(/href=["']([^"']+)["'][^>]*id=["']downloadButton["']/i)?.[1] || html.match(/https?:\\?\/\\?\/download\d+\.mediafire\.com\/[^"'\\\s]+/i)?.[0]?.replace(/\\\//g, '/'),
              filename = html.match(/data-filename=["']([^"']+)["']/i)?.[1] || html.match(/<title[^>]*>(.*?)<\/title>/is)?.[1]?.replace(/\s*\|\s*MediaFire.*$/i, '').trim() || 'mediafire-file'

        if (!downloadUrl) return xp.sendMessage(chat.id, { text: 'Direct download link tidak ditemukan.' }, { quoted: m })

        const response = await fetch(downloadUrl, { headers, signal: AbortSignal.timeout(60000), redirect: 'follow' })

        if (!response.ok) throw new Error(`Download HTTP ${response.status}`)

        const contentLength = Number(response.headers.get('content-length') || 0)

        if (contentLength > 1e8) return xp.sendMessage(chat.id, { text: 'Ukuran file melebihi batas 100 MB.' }, { quoted: m })

        const chunks = []
        let size = 0

        for await (const chunk of response.body) {
          const data = Buffer.from(chunk)

          size += data.length
          if (size > 1e8) throw new Error('File melebihi batas 100 MB.')

          chunks.push(data)
        }

        const buffer = Buffer.concat(chunks),
              mime = response.headers.get('content-type')?.split(';')[0] || 'application/octet-stream',
              filesize = `${(buffer.length / 1e6).toFixed(2)} MB`,
              type = mime.startsWith('image/') ? 'image' : mime.startsWith('video/') ? 'video' : mime.startsWith('audio/') ? 'audio' : 'document'

        await xp.sendMessage(chat.id, { [type]: buffer, mimetype: mime, ...(type === 'document' ? { fileName: filename } : {}), ...(type !== 'audio' ? { caption: `*M E D I A F I R E*\nNama: ${filename}\nUkuran: ${filesize}` } : {}) }, { quoted: m })
      } catch (e) {
        err(`error pada ${cmd}`, e)
        call(xp, e, m, cmd)
      }
    }
  })

  ev.on({
    name: 'pindl',
    cmd: ['pindl', 'pin'],
    tags: 'Download Menu',
    desc: 'mendownload video dari pin',
    owner: !1,
    premium: !1,
    prefix: !0,
    money: 0,
    exp: 0.3,

    run: async (xp, m, {
      args,
      chat,
      cmd,
      prefix
    }) => {
      try {
        const url = chat.quoted.txt || args.join(' '),
              match = url?.match(/https?:\/\/[^\s]+/gi),
              link = match ? match[0] : null

        if (!link || !/pin\.it/i.test(link)) return xp.sendMessage(chat.id, { text: `reply/kirim link pin nya contoh:\n${prefix}${cmd} https://pin.it/1YNzogEJv` }, { quoted: m })

        await xp.sendMessage(chat.id, { react: { text: '⏳', key: m.key } })

        let res = null,
            type = null

        if (!res) {
          try {
            const api1 = await fetch(`https://api.azbry.com/api/download/pinterest?url=${link}`).then(r => r.json())

            if (api1?.status && api1?.result?.download) {
              res = api1.result.download
              type = api1.result.type
            }
          } catch {
            addErr(cmd)
          }
        }

        let txt = `${head}${opb} *P I N  D L* ${clb}\n`
            txt += `${body} ${btn} *Type:* ${type}\n`
            txt += `${foot}${line}`

        if (res) {
          try {
            await xp.sendMessage(chat.id, { video: { url: res }, caption: txt }, { quoted: m })
          } catch {
            try {
              await xp.sendMessage(chat.id, { image: { url: res }, caption: txt }, { quoted: m })
            } catch {
              addErr(cmd)
              return xp.sendMessage(chat.id, { text: 'media tidak ditemukan' }, { quoted: m })
            }
          }
        } else {
          addErr(cmd)
          return xp.sendMessage(chat.id, { text: 'res tidak ada' }, { quoted: m })
        }
      } catch (e) {
        err(`error pada ${cmd}`, e)
        call(xp, e, m, cmd)
      }
    }
  })

  ev.on({
    name: 'pins',
    cmd: ['pins'],
    tags: 'Download Menu',
    desc: 'mencari gambar dari pinterest',
    owner: !1,
    premium: !1,
    prefix: !0,
    money: 0,
    exp: 0.1,

    run: async (xp, m, {
      args,
      chat,
      cmd,
      prefix
    }) => {
      try {
        const query = args?.join(' ')

        if (!query) return xp.sendMessage(chat.id, { text: `masukan kata kunci\ncontoh: ${prefix}${cmd} kucing` }, { quoted: m })

        let res = null,
            desc = null

        await xp.sendMessage(chat.id, { react: { text: '⏳', key: m.key } })

        if (!res) {
          try {
            const api1 = await fetch(`https://api.siputzx.my.id/api/s/pinterest`,
                  {
                    method: 'POST',
                    headers: {
                      'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                      query,
                      type: 'image'
                    })
                  }).then(r => r.json()),
                  rand = Math.floor(Math.random() * api1?.data.length)

            if (api1?.status && api1?.data) {
              res = api1?.data?.[rand]?.image_url
              desc = api1?.data?.[rand]?.description
            }
          } catch {
            addErr(cmd)
          }
        }

        if (!res) return xp.sendMessage(chat.id, { text: 'semua api gagal' }, { quoted: m })

        return xp.sendMessage(chat.id, { image: { url: res }, caption: desc }, { quoted: m })
      } catch (e) {
        err(`error pada ${cmd}`, e)
        call(xp, e, m, cmd)
      }
    }
  })

  ev.on({
    name: 'play',
    cmd: ['play', 'putar'],
    tags: 'Download Menu',
    desc: 'mencari lagu di YouTube dan memutarnya',
    owner: !1,
    premium: !1,
    prefix: !0,
    money: 0,
    exp: 0.1,

    run: async (xp, m, {
      args,
      chat,
      cmd,
      prefix
    }) => {
      try {
        const query = args?.join(' ')

        if (!query) return xp.sendMessage(chat.id, { text: `masukan judul lagu\ncontoh ${prefix}${cmd} migration of bird` }, { quoted: m })

        let res = null,
            data = null,
            image = null

        if (!res) {
          try {
            const api1 = await fetch(`https://api.nexray.eu.cc/downloader/ytmp3?url=${encodeURIComponent(query)}`).then(r => r.json())

            if (api1?.status && api1?.result?.mp3) {
              res = api1?.result?.url
              data = api1?.result
            }
          } catch {
            addErr(cmd)
          }
        }

        if (!res) {
          try {
            const api2 = await fetch(`${sylva.web}/api/search/play?q=${encodeURIComponent(query)}&apikey=${sylva.key}`).then(r => r.json())

            if (api2?.status && api2?.result?.url) {
              res = api2?.result?.url
              data = api2?.result
            }
          } catch {
            addErr(cmd)
          }
        }

        if (!res) {
          const data = await sub('play', query, m)

          await xp.sendMessage(chat.id, { react: { text: '⏳', key: m.key } })

          return await xp.sendMessage(chat.id, { audio: data, mimetype: 'audio/mpeg', ptt: !1 }, { quoted: m })
        }

        if (!res) {
          addErr(cmd)
          return xp.sendMessage(chat.id, { text: 'musik tidak ditemukan' }, { quoted: m })
        }

        const links = res?.match(/https?:\/\/[^\s]+/gi),
              musicurl = links[0]

        if (!musicurl) {
          addErr(cmd)
          return xp.sendMessage(chat.id, { text: 'link video tidak ditemukan' }, { quoted: m })
        }

        let txt = `Info Pencarian\n\n`
            txt += `${head} ${opb} M U S I C ${clb}\n`
            txt += `${body} ${btn} *Title:* ${data?.title || data?.filename || data?.result?.title || 'Tidak diketahui'}\n`
            txt += `${body} ${btn} *Author:* ${data?.author || 'Tidak diketahui'}\n`
            txt += `${body} ${btn} *Durasi:* ${data?.duration_timestamp || data?.result?.duration ||'Tidak diketahui'}\n`
            txt += `${body} ${btn} *Views:* ${data?.views || 'Tidak diketahui'}\n`
            txt += `${foot}${line}`

        await xp.sendMsg(chat.id, { text: txt, image }, m)

        await xp.sendMessage(chat.id, { audio: { url: musicurl }, mimetype: 'audio/mpeg', ptt: !1 }, { quoted: m })
      } catch (e) {
        err(`error pada ${cmd}`, e)
        call(xp, e, m, cmd)
      }
    }
  })

  ev.on({
    name: 'tiktok',
    cmd: ['tt', 'tiktok'],
    tags: 'Download Menu',
    desc: 'download tiktok video',
    owner: !1,
    premium: !1,
    prefix: !0,
    money: 0,
    exp: 0.1,

    run: async (xp, m, {
      args,
      chat,
      cmd,
      prefix
    }) => {
      try {
        const txt = chat.quoted.txt || args.join(' '),
              match = txt?.match(/https?:\/\/[^\s]+/gi),
              link = match ? match[0] : null

        if (!link || !/(vt|vm)\.tiktok\.com/i.test(link)) return xp.sendMessage(chat.id, { text: !link ? `reply/kirim link tiktok nya\ncontoh: ${prefix}${cmd} https://vt.tiktok.com/7494086723190721798/` : 'Link tidak valid' }, { quoted: m })

        await xp.sendMessage(chat.id, { react: { text: '⏳', key: m.key } })

        const { data } = await axios.post(
          'https://tikwm.com/api/',
          qs.stringify({
            url: link,
            count: 1.2e1,
            cursor: 0e0,
            web: 1e0,
            hd: 1e0
          }),
          {
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
              Accept: 'application/json, text/javascript, */*; q=0.01',
              'X-Requested-With': 'XMLHttpRequest',
              'User-Agent': 'Mozilla/5.0 (Linux; Android 10)',
              Referer: 'https://tikwm.com/'
            }
          }
        )

        if (data.code !== 0e0) {
          addErr(cmd)
          throw new Error('Gagal mengambil data dari TikTok')
        }

        const res = data.data,
              rawSize = res.hd_size || res.size || 0,
              sizeText = rawSize >= 1024 * 1024 ? (rawSize / 1024 / 1024).toFixed(2) + ' MB' : (rawSize / 1024).toFixed(2) + ' KB',
              cap = `${head} ${opb} *T I K T O K* ${clb}\n`
                       + `${body} ${btn} *Title:* ${res.title}\n`
                       + `${body} ${btn} *Region:* ${res.region}\n`
                       + `${body} ${btn} *Duration:* ${res.duration}\n`
                       + `${body} ${btn} *Size:* ${sizeText}\n`
                       + `${body} ${btn} *Author:* ${res.author.nickname}\n`
                       + `${body} ${btn} *Tag:* ${res.author.unique_id}\n`
                       + `${foot}${line}`

        if ((res.images && Array.isArray(res.images) && res.images.length > 0) || !0) {
          if (res.images && Array.isArray(res.images) && res.images.length > 0) {
            for (let i of res.images)
              await xp.sendMessage(chat.id, { image: { url: i } }, { quoted: m })
          } else {
            await xp.sendMessage(chat.id, {
              video: { url: 'https://tikwm.com' + (res.hdplay || res.play) },
              caption: cap,
              contextInfo: {
                forwardingScore: 1,
                isForwarded: !0,
                forwardedNewsletterMessageInfo: {
                  newsletterJid: idCh,
                  newsletterName: `klik disini untuk dukung ${botName}`
                }
              }
            }, { quoted: m })

            if (res.music_info?.play)
              await xp.sendMessage(chat.id, {
                audio: { url: res.music_info.play },
                mimetype: 'audio/mpeg',
                contextInfo: {
                  forwardingScore: 1,
                  isForwarded: !0,
                  forwardedNewsletterMessageInfo: {
                    newsletterJid: idCh,
                    newsletterName: `klik disini untuk dukung ${botName}`
                  }
                }
              }, { quoted: m })
          }
        }
      } catch (e) {
        err(`error pada ${cmd}`, e)
        call(xp, e, m, cmd)
      }
    }
  })

  ev.on({
    name: 'ytdl',
    cmd: ['yt', 'ytdl'],
    tags: 'Download Menu',
    desc: 'download youtube mp4/mp3',
    owner: !1,
    premium: !1,
    prefix: !0,
    money: 0,
    exp: 0.1,

    run: async (xp, m, {
      args,
      chat,
      cmd,
      prefix
    }) => {
      try {
        let f, u

        if (args.length === 1) {
          f = 'mp4',
          u = args[0]
        } else {
          [f, u] = args
        }

        const fmt = (f || '').toLowerCase(),
              isMp3 = fmt === 'mp3'

        if (!u) return xp.sendMessage(chat.id, { text: `Masukan link YouTube\nContoh:\n${prefix}${cmd} mp4 <url>\n${prefix}${cmd} mp3 <url>\n${prefix}${cmd} <url> ( opsional mp4 )` }, { quoted: m })

        await xp.sendMessage(chat.id, { react: { text: '⏳', key: m.key } })

        if (isMp3) {
          try {
            const res = await sub('yt3', u, m)

            if (!res) return xp.sendMessage(chat.id, { text: 'audio tidak ditemukan' }, { quoted: m })

            return xp.sendMessage(chat.id, { audio: res, mimetype: 'audio/mpeg', caption: '*Y O U T U B E*' }, { quoted: m })
          } catch {
            addErr(cmd)
          }
        } else {
          try {
            const res = await sub('yt4', u, m)

            if (!res) return xp.sendMessage(chat.id, { text: 'video tidak ditemukan' }, { quoted: m })

            return xp.sendMessage(chat.id, { video: res, caption: '*Y O U T U B E*' }, { quoted: m })
          } catch {
            addErr(cmd)
          }
        }
      } catch (e) {
        err(`error pada ${cmd}`, e)
        call(xp, e, m, cmd)
      }
    }
  })
}