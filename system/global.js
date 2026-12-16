import fs from 'fs'
import path from 'path'
import sys from './sys.js'
import { number, makeInMemoryStore, trimSender, toJid, botFullName, botName } from './helper.js'
import { call, func, groupCache, addErr, saveErr, downloadMedia, sub, loadMessage } from './function.js'
import { bell } from '../cmd/interactive.js'
import { db, gm, gc, save, get } from './db/data.js'

const store = makeInMemoryStore(),
      trialBuff = new Map()

const config = './system/set/config.json',
      apidb = './system/set/api.json',
      gamedb = './system/set/game.json',
      readmore = '\u200E'.repeat(4e3 + 1),
      cfg = () => JSON.parse(fs.readFileSync(config, 'utf-8')),
      api = () => JSON.parse(fs.readFileSync(apidb, 'utf-8')),
      cfggame = () => JSON.parse(fs.readFileSync(gamedb, 'utf-8')),
      getCfg = {
        prefix: () => cfg().botSetting.menuSetting.prefix || '.',
        botName: () => botName(),
        botFullName: () => botFullName(),
        nameBot: () => cfg().botSetting.nameBot,
        fullNameBot: () => cfg().botSetting.fullNameBot,
        logic: () => cfg().botSetting.logic,
        head: () => cfg().botSetting.menuSetting.frame.head,
        body: () => cfg().botSetting.menuSetting.frame.body,
        foot: () => cfg().botSetting.menuSetting.frame.foot,
        opb: () => cfg().botSetting.menuSetting.brackets?.[0],
        clb: () => cfg().botSetting.menuSetting.brackets?.[1],
        line: () => cfg().botSetting.menuSetting.line,
        btn: () => cfg().botSetting.menuSetting.btn,
        idCh: () => cfg().botSetting.menuSetting.idCh,
        thumbnail: () => cfg().botSetting.menuSetting.thumbnail,
        role: () => cfg().botSetting.role,
        autoStc: () => cfg().ownerSetting.autoStiker,
        txtPrem: () => cfg().textMessage.premium,
        isGroup: () => cfg().botSetting.isGroup,
        ownerName: () => cfg().ownerSetting.ownerName,
        authBlock: () => cfg().ownerSetting.authBlock,
        linkPriview: () => cfg().ownerSetting.linkPriview,
        ownerNumber: () => cfg().ownerSetting.ownerNumber,
        public: () => cfg().ownerSetting.public,
        loadChat: () => cfg().ownerSetting.loadChat,
        sendType: () => cfg().botSetting.sendType,
        autoTxt: () => cfg().botSetting.autoRandomTxt,
        aivn: () => cfg().botSetting.aivn,
        footer: () => cfg().botSetting.menuSetting.footer,
        modd: () => cfg().ownerSetting.moderator,
        termai: () => api().apikey.termai,
        sylva: () => api().apikey.sylva,
        cfggame: () => cfggame()
      },
      gtr = {
        ...Object.fromEntries(Object.keys(getCfg).map(k => [k, getCfg[k]])),
        __cfg: Object.keys(getCfg),
        trialBuff,
        addErr,
        saveErr,
        downloadMedia,
        loadMessage,
        db,
        gm,
        gc,
        save,
        sub,
        toJid,
        get,
        groupCache,
        number,
        readmore,
        store,
        call,
        trimSender,
        func,
        bell,
        log: (...a) => console.log(...a),
        err: (...a) => console.error(...a)
      }

Object.assign(gtr, sys)

for (const k in gtr) 
  k !== '__cfg' && Object.defineProperty(global, k, {
    enumerable: true,
    configurable: true,
    get: () => gtr.__cfg.includes(k) && typeof gtr[k] === 'function'
      ? gtr[k]()
      : gtr[k]
  });

export default global