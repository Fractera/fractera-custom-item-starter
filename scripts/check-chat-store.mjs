// check-chat-store — every conversation of this element is a chat of the AI SDK's model, kept through ONE door (node step 968-A1).
//
// Why: the law of both instructions, «Every conversation is a chat of the AI SDK's model, and `lib/chat/store.mjs` is its only door».
// The owner of the node, 2026-12-14, Telegram 1096: «изначально в самом начале … зафиксируем требования работать именно в таком
// формате». A second message store works perfectly on the day it is born; the loss shows only later — a feed that misses half the
// talk, files nobody deletes, an executor whose memory has no matter. So the build refuses it the moment it appears.
//
// Three rules, over the tracked and the new files of lib, app, _tools, scripts, components, services:
//   1. only `lib/chat/store.mjs` writes the chat tables (INSERT, REPLACE, UPDATE, DELETE on chat_chats, chat_messages, chat_files, chat_branches);
//   2. only `lib/chat/tables.mjs` declares, alters or drops them;
//   3. no other file declares a table named for talk (message, chat, conversation, dialog, transcript) — a second message store.
//      A name in KNOWN is an exception said aloud, with the step that removes it;
//   4. once `lib/chat/tables.mjs` is born (968-A2): its tables keep every column of SHAPE — the format stands on them; an element's
//      extra column is fine — and the server's SCHEMA (`lib/db/index.ts`) runs them.
// Proven by breaking: `node scripts/check-chat-store.test.mjs`. `--root <dir>` checks another tree (the test runs it on planted copies).

import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const args = process.argv.slice(2)
const rootAt = args.indexOf('--root')
const ROOT = rootAt >= 0 ? args[rootAt + 1] : process.cwd()
const DIRS = ['lib', 'app', '_tools', 'scripts', 'components', 'services']
const STORE = 'lib/chat/store.mjs'
const TABLES_FILE = 'lib/chat/tables.mjs'
const SELF = ['scripts/check-chat-store.mjs', 'scripts/check-chat-store.test.mjs']
// The store's own samples write past it on purpose — the tests break the file and branch index to rebuild them, the bench fills 200 000 rows.
const SAMPLES = ['lib/chat/store.test.mjs', 'lib/chat/store.bench.mjs', 'lib/chat/branches.test.mjs']
const CHAT = '(chat_chats|chat_messages|chat_files|chat_branches)'
const Q = '["`\\[]?'
const WRITE = new RegExp(`\\b(?:INSERT\\s+(?:OR\\s+\\w+\\s+)?INTO|REPLACE\\s+INTO|UPDATE(?:\\s+OR\\s+\\w+)?|DELETE\\s+FROM)\\s+${Q}${CHAT}\\b`, 'gi')
const DDL = new RegExp(`\\b(?:CREATE\\s+(?:TEMP(?:ORARY)?\\s+)?TABLE(?:\\s+IF\\s+NOT\\s+EXISTS)?|ALTER\\s+TABLE|DROP\\s+TABLE(?:\\s+IF\\s+EXISTS)?)\\s+${Q}${CHAT}\\b`, 'gi')
const ANY_TABLE = new RegExp(`\\bCREATE\\s+(?:TEMP(?:ORARY)?\\s+|VIRTUAL\\s+)?TABLE(?:\\s+IF\\s+NOT\\s+EXISTS)?\\s+${Q}([A-Za-z_]\\w*)`, 'gi')
const TALK = /message|chat|conversation|dialog|transcript/i
// Exceptions said aloud — each bound to its one file, with the step that removes it.
// None today: the Telegram Desk sample's own tgdesk_messages moved into the chat store in 968-A2.
const KNOWN = {}

// The columns the chat format stands on — pinned HERE, apart from the declaration, so a column is never lost by one edit.
const SHAPE = {
  chat_chats: ['id', 'title', 'created_at', 'session_id', 'tg_thread'],
  chat_messages: ['id', 'chat_id', 'branch', 'role', 'at', 'via', 'author', 'tg_chat', 'tg_msg', 'reply_to', 'parts', 'text', 'metadata'],
  chat_files: ['message_id', 'idx', 'storage_id', 'media_type', 'filename'],
  // 968-D1: the branches' index — rebuilt from `data-branch` / `data-branch-state` parts by reindexChat
  chat_branches: ['id', 'chat_id', 'parent', 'title', 'parties', 'message_id', 'at', 'state', 'state_at', 'reason'],
}

const problems = []
let files = []
try {
  files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '--', ...DIRS], { cwd: ROOT, encoding: 'utf8' })
    .split('\n').filter((f) => /\.((c|m)?(j|t)sx?|sql)$/.test(f))
} catch {
  problems.push('git ls-files failed — the guard cannot see the tree')
}

const lineOf = (src, at) => src.slice(0, at).split('\n').length
for (const f of new Set(files)) {
  const full = join(ROOT, f)
  if (SELF.includes(f) || !existsSync(full)) continue
  const src = readFileSync(full, 'utf8')
  if (f !== STORE && !SAMPLES.includes(f)) {
    for (const m of src.matchAll(WRITE)) problems.push(`${f}:${lineOf(src, m.index)}: writes ${m[1]} outside ${STORE} — save through its functions, never a second writer`)
  }
  if (f !== TABLES_FILE) {
    for (const m of src.matchAll(DDL)) problems.push(`${f}:${lineOf(src, m.index)}: declares or changes ${m[1]} outside ${TABLES_FILE} — the chat tables have one declaration`)
    for (const m of src.matchAll(ANY_TABLE)) {
      const name = m[1]
      if (!TALK.test(name) || /^chat_(chats|messages|files|branches)$/i.test(name) || KNOWN[name]?.file === f) continue
      problems.push(`${f}:${lineOf(src, m.index)}: a table for talk «${name}» — a second message store; keep the talk as a chat through ${STORE}`)
    }
  }
}

const tablesAt = join(ROOT, TABLES_FILE)
if (existsSync(tablesAt)) {
  try {
    const { CHAT_TABLES } = await import(pathToFileURL(tablesAt).href)
    const db = new (createRequire(import.meta.url)('better-sqlite3'))(':memory:')
    db.exec(CHAT_TABLES)
    for (const [table, columns] of Object.entries(SHAPE)) {
      const have = new Set(db.prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name))
      const lost = columns.filter((c) => !have.has(c))
      if (!have.size) problems.push(`${TABLES_FILE}: ${table} is not declared — the chat format needs it`)
      else if (lost.length) problems.push(`${TABLES_FILE}: ${table} lost ${lost.join(', ')} — the chat format stands on them`)
    }
    db.close()
  } catch (e) {
    problems.push(`${TABLES_FILE}: its CHAT_TABLES do not run — ${String(e?.message ?? e).split('\n')[0].slice(0, 200)}`)
  }
  const schema = join(ROOT, 'lib/db/index.ts')
  if (existsSync(schema) && !readFileSync(schema, 'utf8').includes('${CHAT_TABLES}')) problems.push('lib/db/index.ts: its SCHEMA does not run ${CHAT_TABLES} — the server would never create the chat tables')
}

if (problems.length) {
  for (const p of problems) console.error(`  ✗ ${p}`)
  console.error(`===CHAT_STORE_FAILED=== ${problems.length}`)
  process.exit(1)
}
const writer = existsSync(join(ROOT, STORE)) ? `written only by ${STORE}` : `not written anywhere (${STORE} is not born yet)`
console.log(`===CHAT_STORE_OK=== ${files.length} files: the chat tables ${writer}, no second message store; exceptions said aloud: ${Object.keys(KNOWN).join(', ') || 'none'}`)
