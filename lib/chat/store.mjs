// THE CHAT STORE — the only door to this element's conversations (node step 968-A2; the law of both instructions: «Every conversation
// is a chat of the AI SDK's model, and `lib/chat/store.mjs` is its only door»). Every function takes the executor
// `sql(text, params) → rows` — the server's (`lib/db/index.ts`) or a script's (`lib/projects/store.mjs` → `sqlFor`) — and runs ONE
// statement per call: the data door has no transaction, so every statement is safe to repeat and a failure in the middle leaves
// nothing a retry cannot finish (a file is dropped from «Хранилище» BEFORE its rows, never after).
// The shape is Vercel Chat's (README.md): parts kept as JSON exactly as the AI SDK gives them, the `limit + 1 → more` page. Ours: the
// (at, id) cursor, the Telegram key, the file index, the closed list of authors, and a message checked by the AI SDK before it is kept.
import { randomBytes } from 'node:crypto'
import { safeValidateUIMessages } from 'ai'
import { ensureChatTables } from './tables.mjs'

export { ensureChatTables }
export const GENERAL = 'general'
export const ROLES = ['user', 'assistant', 'system']
export const VIAS = ['telegram', 'miniapp', 'terminal', 'clock', 'node', 'import']
export const MAX_PARTS_BYTES = 512 * 1024
const ID = /^[A-Za-z0-9_-]{1,64}$/
// person:<telegram or sign-in id> · agent (the one your person talks to) · executor (a matter's own session) · clock · node ·
// party:<name> (an outside person whose words an agent relays — a branch of a matter).
const AUTHOR = /^(agent|executor|clock|node|person:[A-Za-z0-9_.-]{1,64}|party:[^\n]{1,80})$/
const STORAGE = 'storage:'
const CHUNK = 400

export const isId = (v) => typeof v === 'string' && ID.test(v)
/** A file part's url for a file kept in «Хранилище»: `storage:<its id>`; the element's door turns it into an address (A3). */
export const storageUrl = (storageId) => `${STORAGE}${storageId}`
export const storageIdOf = (url) => (typeof url === 'string' && url.startsWith(STORAGE) && isId(url.slice(STORAGE.length)) ? url.slice(STORAGE.length) : null)
/** A part's identity is its address — a message is never rewritten part by part. */
export const partAddress = (messageId, idx) => `${messageId}#${idx}`

let lastMs = 0
let seq = 0
/** A message id that sorts by its birth, so messages born in one millisecond keep their order (the cursor's second half). */
export function newMessageId(now = Date.now()) {
  const ms = Math.max(now, lastMs)
  seq = ms === lastMs ? seq + 1 : 0
  lastMs = ms
  return `m${ms.toString(36).padStart(9, '0')}${seq.toString(36).padStart(3, '0')}${randomBytes(3).toString('hex')}`
}

const fail = (what) => { throw new Error(`chat store: ${what}`) }
const chunks = (list) => Array.from({ length: Math.ceil(list.length / CHUNK) }, (_, i) => list.slice(i * CHUNK, (i + 1) * CHUNK))
const marks = (n, one = '?') => Array(n).fill(one).join(', ')
const textOf = (parts) => parts.filter((p) => p.type === 'text').map((p) => p.text).join('\n')
const filesOf = (parts) => parts.flatMap((p, idx) => {
  const storageId = p.type === 'file' ? storageIdOf(p.url) : null
  return storageId ? [{ idx, storageId, mediaType: p.mediaType ?? null, filename: p.filename ?? null }] : []
})

/** A row of chat_messages → a `UIMessage` whose metadata carries at, via, author and, when set, branch, tg, replyTo. */
function messageOf(r) {
  const metadata = { ...(r.metadata ? JSON.parse(r.metadata) : {}), at: r.at, via: r.via, author: r.author }
  if (r.branch != null) metadata.branch = r.branch
  if (r.tg_chat != null) metadata.tg = { chat: r.tg_chat, msg: r.tg_msg }
  if (r.reply_to != null) metadata.replyTo = r.reply_to
  return { id: r.id, role: r.role, parts: JSON.parse(r.parts), metadata }
}

async function indexFiles(sql, messageId, parts) {
  for (const part of chunks(filesOf(parts))) {
    await sql(`INSERT INTO chat_files (message_id, idx, storage_id, media_type, filename) VALUES ${marks(part.length, '(?, ?, ?, ?, ?)')}
      ON CONFLICT DO NOTHING`, part.flatMap((f) => [messageId, f.idx, f.storageId, f.mediaType, f.filename]))
  }
}

/** A chat — a matter (its id) or `general`: created when missing; title, session and Telegram topic replaced only when given. */
export async function saveChat(sql, { id, title = null, sessionId = null, tgThread = null }) {
  if (!isId(id)) fail(`a chat id is letters, digits, _ or -, at most 64: «${id}»`)
  await sql(`INSERT INTO chat_chats (id, title, created_at, session_id, tg_thread) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET title = COALESCE(excluded.title, title), session_id = COALESCE(excluded.session_id, session_id),
    tg_thread = COALESCE(excluded.tg_thread, tg_thread)`, [id, title, Date.now(), sessionId, tgThread])
}

const CHAT_ROW = 'SELECT c.*, (SELECT MAX(at) FROM chat_messages m WHERE m.chat_id = c.id) AS last_at FROM chat_chats c'
export async function getChat(sql, id) {
  return (await sql(`${CHAT_ROW} WHERE c.id = ?`, [id]))[0] ?? null
}
export async function listChats(sql, { limit = 50 } = {}) {
  return sql(`${CHAT_ROW} ORDER BY COALESCE(last_at, c.created_at) DESC LIMIT ?`, [Math.min(Math.max(limit, 1), 500)])
}

/**
 * Keeps one `UIMessage` in a chat. Its metadata may carry `at` (ms, default now), `via` (VIAS), `author` (the closed list), `branch`,
 * `tg: { chat, msg }`, `replyTo`; the rest of the metadata is kept as it is. Checked by the AI SDK first: a broken message leaves no row.
 * The same Telegram message twice → one row: `stored: false` and the id kept the first time (drop a file uploaded for the second).
 * @returns {Promise<{ id: string, chatId: string, stored: boolean }>}
 */
export async function saveMessage(sql, chatId, message) {
  if (!isId(chatId)) fail(`a chat id is letters, digits, _ or -, at most 64: «${chatId}»`)
  const { at = Date.now(), via, author, branch = null, tg = null, replyTo = null, ...rest } = message?.metadata ?? {}
  const id = message?.id ?? newMessageId()
  if (!isId(id)) fail(`a message id is letters, digits, _ or -, at most 64: «${id}»`)
  if (!ROLES.includes(message?.role)) fail(`role «${message?.role}» — one of ${ROLES.join(', ')}`)
  if (!Number.isSafeInteger(at) || at <= 0) fail(`metadata.at is milliseconds since 1970: «${at}»`)
  if (!VIAS.includes(via)) fail(`metadata.via «${via}» — one of ${VIAS.join(', ')}`)
  if (typeof author !== 'string' || !AUTHOR.test(author)) fail(`metadata.author «${author}» — agent, executor, clock, node, person:<id> or party:<name>`)
  if (branch !== null && !isId(branch)) fail(`metadata.branch is the id of the branch's event: «${branch}»`)
  if (replyTo !== null && !isId(replyTo)) fail(`metadata.replyTo is a message id: «${replyTo}»`)
  if (tg !== null && !(Number.isSafeInteger(tg?.chat) && Number.isSafeInteger(tg?.msg))) fail('metadata.tg is { chat, msg } — two integers of Telegram')
  const checked = await safeValidateUIMessages({ messages: [{ id, role: message.role, parts: message.parts, metadata: message.metadata }] })
  if (!checked.success) fail(`not a UIMessage of the AI SDK — ${String(checked.error?.message ?? checked.error).split('\n')[0].slice(0, 300)}`)
  const parts = JSON.stringify(message.parts)
  if (Buffer.byteLength(parts) > MAX_PARTS_BYTES) fail(`the parts weigh ${Buffer.byteLength(parts)} bytes, at most ${MAX_PARTS_BYTES}: a file goes to «Хранилище» and its part holds storage:<id>`)
  await sql('INSERT INTO chat_chats (id, created_at) VALUES (?, ?) ON CONFLICT(id) DO NOTHING', [chatId, Date.now()])
  await sql(`INSERT INTO chat_messages (id, chat_id, branch, role, at, via, author, tg_chat, tg_msg, reply_to, parts, text, metadata)
    VALUES (${marks(13)}) ON CONFLICT DO NOTHING`, [id, chatId, branch, message.role, at, via, author, tg?.chat ?? null, tg?.msg ?? null,
    replyTo, parts, textOf(message.parts), Object.keys(rest).length ? JSON.stringify(rest) : null])
  const [kept] = tg
    ? await sql('SELECT id, chat_id FROM chat_messages WHERE tg_chat = ? AND tg_msg = ?', [tg.chat, tg.msg])
    : await sql('SELECT id, chat_id FROM chat_messages WHERE id = ?', [id])
  if (!kept) fail(`message ${id} was not kept: its id belongs to another message`)
  const stored = kept.id === id
  if (stored) await indexFiles(sql, id, message.parts)
  return { id: kept.id, chatId: kept.chat_id, stored }
}

export async function getMessage(sql, id) {
  const [r] = await sql('SELECT * FROM chat_messages WHERE id = ?', [id])
  return r ? messageOf(r) : null
}

/** Which chat and message a Telegram message became — the exact input of a reply or a button pressed under it. */
export async function chatOfTelegram(sql, tgChat, tgMsg) {
  const [r] = await sql('SELECT id, chat_id FROM chat_messages WHERE tg_chat = ? AND tg_msg = ?', [tgChat, tgMsg])
  return r ? { chatId: r.chat_id, messageId: r.id } : null
}

/**
 * A page of a chat, oldest first: the latest `limit` (default 10, at most 200), or `before` / `after` / `around` a message id; `branch`
 * given (an id, or null for the trunk) — that branch only. `before` / `after` in the answer say whether older / newer messages remain.
 * @returns {Promise<{ messages: Array<{ id: string, role: string, parts: unknown[], metadata: Record<string, unknown> }>, before: boolean, after: boolean }>}
 */
export async function loadChat(sql, chatId, opts = {}) {
  const n = Math.min(Math.max(Number.isSafeInteger(opts.limit) ? opts.limit : 10, 1), 200)
  const where = 'branch' in opts ? 'chat_id = ? AND branch IS ?' : 'chat_id = ?'
  const base = 'branch' in opts ? [chatId, opts.branch ?? null] : [chatId]
  const older = (a, k) => sql(`SELECT * FROM chat_messages WHERE ${where} AND (at, id) < (?, ?) ORDER BY at DESC, id DESC LIMIT ?`, [...base, a.at, a.id, k])
  const newer = (a, k) => sql(`SELECT * FROM chat_messages WHERE ${where} AND (at, id) > (?, ?) ORDER BY at ASC, id ASC LIMIT ?`, [...base, a.at, a.id, k])
  const page = (rows, before, after) => ({ messages: rows.map(messageOf), before, after })
  const anchorId = opts.around ?? opts.before ?? opts.after
  if (anchorId === undefined) {
    const rows = await sql(`SELECT * FROM chat_messages WHERE ${where} ORDER BY at DESC, id DESC LIMIT ?`, [...base, n + 1])
    return page(rows.slice(0, n).reverse(), rows.length > n, false)
  }
  const [anchor] = await sql('SELECT * FROM chat_messages WHERE id = ? AND chat_id = ?', [anchorId, chatId])
  if (!anchor) fail(`message ${anchorId} is not in chat ${chatId}`)
  if (opts.before !== undefined) { const rows = await older(anchor, n + 1); return page(rows.slice(0, n).reverse(), rows.length > n, true) }
  if (opts.after !== undefined) { const rows = await newer(anchor, n + 1); return page(rows.slice(0, n), true, rows.length > n) }
  const nb = Math.floor((n - 1) / 2)
  const na = n - 1 - nb
  const up = await older(anchor, nb + 1)
  const down = await newer(anchor, na + 1)
  return page([...up.slice(0, nb).reverse(), anchor, ...down.slice(0, na)], up.length > nb, down.length > na)
}

/** Moves messages into another chat (a branch grown into its own matter): they become its trunk unless `branch` is given. */
export async function moveMessages(sql, ids, toChat, { branch = null } = {}) {
  if (!isId(toChat) || !Array.isArray(ids) || !ids.every(isId) || (branch !== null && !isId(branch))) fail('moveMessages takes message ids, a chat id and a branch id or null')
  await sql('INSERT INTO chat_chats (id, created_at) VALUES (?, ?) ON CONFLICT(id) DO NOTHING', [toChat, Date.now()])
  for (const part of chunks(ids)) await sql(`UPDATE chat_messages SET chat_id = ?, branch = ? WHERE id IN (${marks(part.length)})`, [toChat, branch, ...part])
  return ids.length
}

/** The file index of one message rebuilt from its parts (when lost). */
export async function reindexFiles(sql, messageId) {
  const [r] = await sql('SELECT parts FROM chat_messages WHERE id = ?', [messageId])
  if (!r) return 0
  await sql('DELETE FROM chat_files WHERE message_id = ?', [messageId])
  const parts = JSON.parse(r.parts)
  await indexFiles(sql, messageId, parts)
  return filesOf(parts).length
}

/** The file behind a part's address, with its chat for the door's access check. */
export async function fileAt(sql, messageId, idx) {
  const [r] = await sql(`SELECT f.storage_id, f.media_type, f.filename, m.chat_id FROM chat_files f JOIN chat_messages m ON m.id = f.message_id
    WHERE f.message_id = ? AND f.idx = ?`, [messageId, idx])
  return r ? { storageId: r.storage_id, mediaType: r.media_type, filename: r.filename, chatId: r.chat_id } : null
}

/** Whether a storage id is a file of a conversation — the open media route refuses it (912-7's lesson: an id is not a permission). */
export async function isChatFile(sql, storageId) {
  return (await sql('SELECT 1 AS held FROM chat_files WHERE storage_id = ? LIMIT 1', [storageId])).length > 0
}

// Deletion goes by the same boundary as keeping (the owner of the node, Telegram 1114): the files that belong ONLY to what is deleted
// leave «Хранилище» first (`dropFile(storageId)`, a 404 counted as gone by the caller), then their index rows, then the messages.
async function dropAndDelete(sql, scope, params, dropFile) {
  const own = await sql(`SELECT DISTINCT f.storage_id AS s FROM chat_files f JOIN chat_messages m ON m.id = f.message_id WHERE ${scope('m')}
    AND f.storage_id NOT IN (SELECT f2.storage_id FROM chat_files f2 JOIN chat_messages o ON o.id = f2.message_id WHERE NOT (${scope('o')}))`,
  [...params, ...params])
  if (own.length && typeof dropFile !== 'function') fail(`${own.length} files in «Хранилище» belong to what is deleted — pass { dropFile(storageId) }: a file is never left behind`)
  for (const { s } of own) await dropFile(s)
  await sql(`DELETE FROM chat_files WHERE message_id IN (SELECT m.id FROM chat_messages m WHERE ${scope('m')})`, params)
  const [{ n }] = await sql(`SELECT COUNT(*) AS n FROM chat_messages m WHERE ${scope('m')}`, params)
  await sql(`DELETE FROM chat_messages WHERE ${scope('chat_messages')}`, params)
  return { messages: n, files: own.length }
}
export const deleteMessage = (sql, id, { dropFile } = {}) => dropAndDelete(sql, (a) => `${a}.id = ?`, [id], dropFile)
export const deleteByAuthor = (sql, author, { dropFile } = {}) => dropAndDelete(sql, (a) => `${a}.author = ?`, [author], dropFile)
export async function deleteChat(sql, chatId, { dropFile } = {}) {
  const gone = await dropAndDelete(sql, (a) => `${a}.chat_id = ?`, [chatId], dropFile)
  await sql('DELETE FROM chat_chats WHERE id = ?', [chatId])
  return gone
}
