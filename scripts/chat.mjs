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
//   npm run chat -- file --message <id> [--idx <n>]               → a file of that message saved into your data folder (tmp/): prints its path
//      (968-C2: a matter's executor looks at the person's photo or document itself — open the printed path)
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { elementEnv, sqlFor, storageFor } from '../lib/projects/store.mjs'
import { branchesOf, chatOfTelegram, ensureChatTables, getBranch, getMessage, loadChat, newMessageId, saveMessage, storageUrl } from '../lib/chat/store.mjs'
import { branchMoved } from '../lib/engine/loop.mjs'
import { runModelOf } from '../lib/chat/run-model.mjs'
import { ensureTables } from '../lib/projects/threads.mjs'
import { storeHeaders } from '../lib/fractera/store-key.mjs'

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
  // 989-3: who spoke — the voice the core's writer of the Telegram talk read (hq, secretary, builder …); the store keeps only its closed list
  if (flags.sender) metadata.sender = String(flags.sender)
  // 971-1: an answer of the agent keeps the model and effort of the session that wrote it — never the person's message (theirs is the choice)
  if (flags.role === 'assistant' || flags.author === 'agent' || flags.author === 'executor') Object.assign(metadata, runModelOf(process.env))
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
  // core step 1011-5: what stands in the branch follows it — its events, its letters; the talk is kept whatever happens here
  await ensureTables(sql).then(() => branchMoved(sql, ROOT, chat)).catch((e) => console.error(`chat: the branch is kept, its events wait for the next fact: ${String(e?.message ?? e).slice(0, 200)}`))
  return { branch: b.id, state, message: saved.id }
}

/** A file part of a kept message from «Хранилище» into the element's data folder (tmp/) — its path; the first file part when no index is named. */
async function fileToDisk(sql, env) {
  const message = String(flags.message ?? '')
  const m = await getMessage(sql, message)
  if (!m) die(`no message «${message}»`)
  const files = m.parts.map((p, idx) => ({ ...p, idx })).filter((p) => p.type === 'file')
  const part = flags.idx === undefined ? files[0] : files.find((p) => p.idx === Number(flags.idx))
  if (!part) die(files.length ? `message ${message} has files at idx ${files.map((p) => p.idx).join(', ')}` : `message ${message} has no file`)
  if (!String(part.url ?? '').startsWith('storage:')) die(`the file is at ${part.url}`)
  const url = String(env.REMOTE_DATA_URL ?? '').trim().replace(/\/+$/, '')
  if (!url) die('no data layer here (REMOTE_DATA_URL)')
  const r = await fetch(`${url}/media/${encodeURIComponent(part.url.slice('storage:'.length))}/file`, { headers: storeHeaders(env), signal: AbortSignal.timeout(60_000) })
  if (!r.ok) die(`«Хранилище» answered ${r.status}`)
  // inside the element's own data folder: the node's guard lets its agent read there, a system temp folder is outside its boundary
  const home = join(env.SERVICE_DATA_DIR || join(ROOT, 'data'), 'tmp')
  mkdirSync(home, { recursive: true })
  const dir = mkdtempSync(join(home, 'chat-file-'))
  const name = basename(String(part.filename ?? '').trim() || `file${Object.entries(TYPES).find(([, t]) => t === part.mediaType)?.[0] ?? ''}`)
  const path = join(dir, name)
  writeFileSync(path, Buffer.from(await r.arrayBuffer()))
  return path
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
  } else if (cmd === 'file') console.log(await fileToDisk(sql, env))
  else die('usage: npm run chat -- save | load | branch | branches | of-telegram | file … (the head of scripts/chat.mjs)')
} catch (e) {
  die(String(e?.message ?? e).replace(/^chat store: /, ''), 1)
}
