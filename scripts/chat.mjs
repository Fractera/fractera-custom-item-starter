#!/usr/bin/env node
// npm run chat — this element's conversations from the terminal and from the node's hooks (node step 968-A3). The only door is
// lib/chat/store.mjs; this command opens it on this element's own database (the data element, or the local file — `sqlFor`) and its
// «Хранилище» (`storageFor`), each with this element's own key.
//   npm run chat -- save --chat <id> --via telegram|miniapp|terminal|clock|node|import --author person:<id>|agent|executor|clock|node|
//                        party:<name> [--role user|assistant|system] [--tg <chat>:<message>] [--at <ms>] [--text "<words>"]
//                        [--file <path>]… [--branch <id>] [--reply-to <id>]
//      → {"id","chatId","stored"}. A Telegram message kept before answers stored: false and uploads nothing; the files go to
//        «Хранилище» first, and a message that is refused takes its uploads back.
//   npm run chat -- load --chat <id> [--around|--before|--after <message id>] [--limit <1…200>] [--branch <id> | --trunk]
//   npm run chat -- of-telegram <telegram chat> <telegram message>   → which chat and message it became (exit 1: none)
// 968-D1 — branches live IN the chat (Roma 1121, 1149, 1151); the agent opens and closes them, the person closes and reopens them in
// the Mini App. Each is one message: an opening stands in the parent's feed (the trunk's without --parent), a close or a reopen in the
// branch itself; a party's words go in with `save --author party:<name> --via relay --branch <id>`.
//   npm run chat -- branch open --chat <id> --title "<Вася · мастер>" [--party <name>]… [--parent <branch>] [--text "<what you say>"]
//      → {"branch","message"}
//   npm run chat -- branch close --chat <id> --branch <id> --reason "<their reason, in their words>" [--text "<what you say>"]
//   npm run chat -- branch reopen --chat <id> --branch <id> [--text "<what you say>"]
//   npm run chat -- branches --chat <id> [--parent <branch>]   → the tiles of one level: state, date, reason, last moment, last line
//   npm run chat -- load … --branch <id> --subtree               → the branch and every sub-branch under it
import { readFileSync } from 'node:fs'
import { basename, extname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { elementEnv, sqlFor, storageFor } from '../lib/projects/store.mjs'
import { branchesOf, chatOfTelegram, ensureChatTables, getBranch, loadChat, newMessageId, saveMessage, storageUrl } from '../lib/chat/store.mjs'

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)))
const TYPES = {
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif',
  '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.webm': 'video/webm',
  '.ogg': 'audio/ogg', '.oga': 'audio/ogg', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.wav': 'audio/wav', '.pdf': 'application/pdf',
}
const die = (why, code = 2) => { console.error(`chat: ${why}`); process.exit(code) }

const [cmd, ...rest] = process.argv.slice(2)
/** @type {Record<string, string | true>} */
const flags = {}
const files = []
const parties = []
const plain = []
for (let i = 0; i < rest.length; i++) {
  const a = rest[i]
  if (!a.startsWith('--')) { plain.push(a); continue }
  const k = a.slice(2)
  if (k === 'trunk' || k === 'subtree') { flags[k] = true; continue }
  const v = rest[++i]
  if (v === undefined) die(`--${k} needs a value`)
  if (k === 'file') files.push(v)
  else if (k === 'party') parties.push(v)
  else flags[k] = v
}

async function save(sql, env) {
  const tg = flags.tg ? String(flags.tg).split(':').map(Number) : null
  if (tg && (tg.length !== 2 || !tg.every(Number.isSafeInteger))) die('--tg is <chat>:<message>, two integers of Telegram')
  if (tg) {
    const kept = await chatOfTelegram(sql, tg[0], tg[1])
    if (kept) return { id: kept.messageId, chatId: kept.chatId, stored: false }
  }
  /** @type {Record<string, unknown>} */
  const metadata = { via: flags.via, author: flags.author }
  if (flags.at) metadata.at = Number(flags.at)
  if (tg) metadata.tg = { chat: tg[0], msg: tg[1] }
  if (flags.branch) metadata.branch = flags.branch
  if (flags['reply-to']) metadata.replyTo = flags['reply-to']
  const parts = flags.text ? [{ type: 'text', text: String(flags.text) }] : []
  const storage = files.length ? storageFor(env) : null
  if (files.length && !storage) die('a file needs «Хранилище»: this computer has no data layer (REMOTE_DATA_URL) or this element no key')
  const put = []
  try {
    for (const f of files) {
      const type = TYPES[extname(f).toLowerCase()] ?? 'application/octet-stream'
      const id = await storage.put(readFileSync(f), basename(f), type)
      put.push(id)
      parts.push({ type: 'file', mediaType: type, filename: basename(f), url: storageUrl(id) })
    }
    const saved = await saveMessage(sql, String(flags.chat ?? ''), { role: flags.role ?? 'user', parts, metadata })
    if (!saved.stored) for (const id of put) await storage.drop(id)
    return saved
  } catch (e) {
    for (const id of put) await storage.drop(id).catch(() => false)
    throw e
  }
}

/** One message of the agent with its branch part — an opening, a close or a reopen. */
async function branchMessage(sql, act) {
  const chat = String(flags.chat ?? '')
  const say = (text) => (flags.text || text ? [{ type: 'text', text: String(flags.text || text) }] : [])
  const meta = { via: 'terminal', author: String(flags.author ?? 'agent') }
  if (act === 'open') {
    if (!flags.title) die('branch open needs --title')
    const id = `b${newMessageId().slice(1)}`
    const parent = flags.parent ? String(flags.parent) : null
    const saved = await saveMessage(sql, chat, { role: 'assistant', parts: [...say(), { type: 'data-branch', data: { id, title: String(flags.title), parties, parent } }],
      metadata: { ...meta, ...(parent ? { branch: parent } : {}) } })
    return { branch: id, message: saved.id }
  }
  if (act !== 'close' && act !== 'reopen') die('branch open | close | reopen')
  const b = flags.branch ? await getBranch(sql, String(flags.branch)) : null
  if (!b || b.chatId !== chat) die(`no branch «${flags.branch ?? ''}» in chat «${chat}»`)
  if (act === 'close' && !flags.reason) die('branch close needs --reason, in the person\'s words')
  const state = act === 'close' ? 'closed' : 'open'
  const saved = await saveMessage(sql, chat, { role: 'assistant', parts: [...say(), { type: 'data-branch-state', data: { branch: b.id, state, reason: act === 'close' ? String(flags.reason) : null } }],
    metadata: { ...meta, branch: b.id } })
  return { branch: b.id, state, message: saved.id }
}

try {
  const env = elementEnv(ROOT)
  const { sql } = sqlFor(ROOT, env)
  await ensureChatTables(sql)
  if (cmd === 'save') console.log(JSON.stringify(await save(sql, env)))
  else if (cmd === 'load') {
    /** @type {Record<string, unknown>} */
    const opts = {}
    for (const k of ['around', 'before', 'after']) if (flags[k]) opts[k] = flags[k]
    if (flags.limit) opts.limit = Number(flags.limit)
    if (flags.trunk) opts.branch = null
    else if (flags.branch) opts.branch = flags.branch
    if (flags.subtree) opts.subtree = true
    console.log(JSON.stringify(await loadChat(sql, String(flags.chat ?? ''), opts)))
  } else if (cmd === 'branch') console.log(JSON.stringify(await branchMessage(sql, plain[0])))
  else if (cmd === 'branches') console.log(JSON.stringify(await branchesOf(sql, String(flags.chat ?? ''), flags.parent ? String(flags.parent) : null)))
  else if (cmd === 'of-telegram') {
    const found = await chatOfTelegram(sql, Number(plain[0]), Number(plain[1]))
    console.log(JSON.stringify(found))
    if (!found) process.exitCode = 1
  } else die('usage: npm run chat -- save | load | branch | branches | of-telegram … (the head of scripts/chat.mjs)')
} catch (e) {
  die(String(e?.message ?? e).replace(/^chat store: /, ''), 1)
}
