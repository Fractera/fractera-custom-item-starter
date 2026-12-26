// THE CHAT STORE — the only door to this element's conversations (node step 968-A2; the law of both instructions: «Every conversation
// is a chat of the AI SDK's model, and `lib/chat/store.mjs` is its only door»). Every function takes the executor
// `sql(text, params) → rows` — the server's (`lib/db/index.ts`) or a script's (`lib/projects/store.mjs` → `sqlFor`) — and runs ONE
// statement per call: the data door has no transaction, so every statement is safe to repeat and a failure in the middle leaves
// nothing a retry cannot finish (a file is dropped from «Хранилище» BEFORE its rows, never after).
// The shape is Vercel Chat's (README.md): parts kept as JSON exactly as the AI SDK gives them, the `limit + 1 → more` page. Ours: the
// (at, id) cursor, the Telegram key, the file index, the closed list of authors, and a message checked by the AI SDK before it is kept.
import { randomBytes, randomUUID } from 'node:crypto'
import { safeValidateUIMessages } from 'ai'
import { z } from 'zod'
import { ensureChatTables } from './tables.mjs'

export { ensureChatTables }
export const GENERAL = 'general'
export const ROLES = ['user', 'assistant', 'system']
export const VIAS = ['telegram', 'miniapp', 'terminal', 'clock', 'node', 'import', 'relay']
export const MAX_PARTS_BYTES = 512 * 1024
const ID = /^[A-Za-z0-9_-]{1,64}$/
// person:<telegram or sign-in id> · agent (the one your person talks to) · executor (a matter's own session) · clock · node ·
// party:<name> (an outside person whose words an agent relays — a branch of a matter).
const AUTHOR = /^(agent|executor|clock|node|person:[A-Za-z0-9_.-]{1,64}|party:[^\n]{1,80})$/
// 989-3 (the owner of the node, 2026-12-19, Telegram 2962: «стандартизировать, кто является отправителем сообщения»; 2963: «Личный Штаб и
// Секретарь в зависимости от задачи»): who spoke an assistant's message — the voices of the node (its first line in Telegram). Only this
// closed list is kept; anything else a caller sends is dropped, and a message without it reads as its role's default (`hq`).
export const SENDER = /^(hq|secretary|builder|reminder|node|matter:[a-z0-9]{12,40})$/
export const senderOf = (message) => (message?.role === 'assistant' ? (SENDER.test(String(message?.metadata?.sender ?? '')) ? message.metadata.sender : 'hq') : null)
const STORAGE = 'storage:'
export const BRANCH_STATES = ['open', 'closed']
// 968-D1: our data parts are a CLOSED list, each checked by its schema inside the AI SDK's own check (`dataSchemas`) — a broken part, or
// a `data-*` part nobody declared, leaves no row. A branch opens in its parent's feed (or the trunk's); its own talk carries its id in
// `metadata.branch`; a close or a reopen is a message of the branch itself (Roma 1151: «закрыта 14 декабря» is a message of that day).
const idOf = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/)
// core step 993-11-1 (Roma, 2026-12-21, Telegram 3499: «интерактивного взаимодействия с Telegram … вернуть в тот самый чат в Проекты»):
// the buttons a Telegram message carried, kept beside its words — rows of keys exactly as the bot sent them (Telegram's own limits: 8 keys
// a row), each a label and an OWN path of this element (never a scheme, never `//`): the chat tool draws them as Telegram's keyboard and
// opens the path in place.
export const KEYS_MAX = 8
const keyOf = z.strictObject({ label: z.string().trim().min(1).max(60), href: z.string().max(512).regex(/^\/(?!\/)\S*$/) })
// core step 993-11-3 (the mock 3564–3567): the card of a work a message carries — a build's state, model, bar and steps — rewritten in
// place on the same message as the work moves (`replaceParts`); the chat tool 1.6.0 draws it at the top of the bubble
const cardOf = z.strictObject({
  title: z.string().trim().min(1).max(200),
  sub: z.string().max(120).nullable().optional(),
  progress: z.strictObject({ done: z.number().int().min(0), all: z.number().int().min(1) }).nullable().optional(),
  items: z.array(z.strictObject({ text: z.string().trim().min(1).max(200), state: z.enum(['done', 'active', 'planned']) })).max(12).optional(),
  note: z.string().max(600).nullable().optional(),
})
export const DATA_SCHEMAS = {
  origin: z.strictObject({ chat: idOf, message: idOf }),
  branch: z.strictObject({ id: idOf, title: z.string().trim().min(1).max(120), parties: z.array(z.string().trim().min(1).max(80)).max(12), parent: idOf.nullable() }),
  'branch-state': z.strictObject({ branch: idOf, state: z.enum(BRANCH_STATES), reason: z.string().trim().max(400).nullable() }),
  buttons: z.strictObject({ rows: z.array(z.array(keyOf).min(1).max(KEYS_MAX)).min(1).max(KEYS_MAX) }),
  card: cardOf,
  // core step 984 (the owner, 2026-12-23, Telegram 3916): what the person's words are about when they came from a screen of the element — a stop
  // of «Карта дня»: its name and one line (its time, its place), drawn over the words as a messenger draws a quote
  quote: z.strictObject({ title: z.string().trim().min(1).max(200), text: z.string().trim().max(200).nullable().optional() }),
}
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
/**
 * 968-C2 (Roma 1121: «a matter's work runs in that matter's own session»): the conversation of the matter's executor — a uuid kept with
 * the matter's chat, made once. The core's run is `--session-id <it>` the first time and `--resume <it>` after: the executor's memory is
 * this matter and only it. The core never decides it — this element keeps it and sends it with every run (`lib/matters/dispatch.mjs`).
 */
export async function sessionOf(sql, chatId) {
  if (!isId(chatId)) fail(`a chat id is letters, digits, _ or -, at most 64: «${chatId}»`)
  await ensureChatTables(sql)
  const kept = (await getChat(sql, chatId))?.session_id
  if (typeof kept === 'string' && SESSION.test(kept)) return kept
  await saveChat(sql, { id: chatId, sessionId: randomUUID() })
  return String((await getChat(sql, chatId))?.session_id ?? '')
}
const SESSION = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

export async function listChats(sql, { limit = 50 } = {}) {
  return sql(`${CHAT_ROW} ORDER BY COALESCE(last_at, c.created_at) DESC LIMIT ?`, [Math.min(Math.max(limit, 1), 500)])
}

/**
 * Keeps one `UIMessage` in a chat. Its metadata may carry `at` (ms, default now), `via` (VIAS), `author` (the closed list), `branch`,
 * `tg: { chat, msg }`, `replyTo`, `sender` (989-3: SENDER, an assistant's only — else dropped); the rest of the metadata is kept as it is. Checked by the AI SDK first: a broken message leaves no row.
 * The same Telegram message twice → one row: `stored: false` and the id kept the first time (drop a file uploaded for the second).
 * @returns {Promise<{ id: string, chatId: string, stored: boolean }>}
 */
export async function saveMessage(sql, chatId, message) {
  if (!isId(chatId)) fail(`a chat id is letters, digits, _ or -, at most 64: «${chatId}»`)
  const { at = Date.now(), via, author, branch = null, tg = null, replyTo = null, sender = null, ...kept0 } = message?.metadata ?? {}
  // 989-3: the sender only from the closed list and only on an assistant's message — never a caller's free text
  const rest = message?.role === 'assistant' && SENDER.test(String(sender ?? '')) ? { ...kept0, sender } : kept0
  const id = message?.id ?? newMessageId()
  if (!isId(id)) fail(`a message id is letters, digits, _ or -, at most 64: «${id}»`)
  if (!ROLES.includes(message?.role)) fail(`role «${message?.role}» — one of ${ROLES.join(', ')}`)
  if (!Number.isSafeInteger(at) || at <= 0) fail(`metadata.at is milliseconds since 1970: «${at}»`)
  if (!VIAS.includes(via)) fail(`metadata.via «${via}» — one of ${VIAS.join(', ')}`)
  if (typeof author !== 'string' || !AUTHOR.test(author)) fail(`metadata.author «${author}» — agent, executor, clock, node, person:<id> or party:<name>`)
  if (branch !== null && !isId(branch)) fail(`metadata.branch is the id of the branch's event: «${branch}»`)
  if (replyTo !== null && !isId(replyTo)) fail(`metadata.replyTo is a message id: «${replyTo}»`)
  if (tg !== null && !(Number.isSafeInteger(tg?.chat) && Number.isSafeInteger(tg?.msg))) fail('metadata.tg is { chat, msg } — two integers of Telegram')
  const checked = await safeValidateUIMessages({ messages: [{ id, role: message.role, parts: message.parts, metadata: message.metadata }], dataSchemas: DATA_SCHEMAS })
  if (!checked.success) fail(`not a UIMessage of the AI SDK — ${String(checked.error?.message ?? checked.error).split('\n')[0].slice(0, 300)}`)
  const parts = JSON.stringify(message.parts)
  if (Buffer.byteLength(parts) > MAX_PARTS_BYTES) fail(`the parts weigh ${Buffer.byteLength(parts)} bytes, at most ${MAX_PARTS_BYTES}: a file goes to «Хранилище» and its part holds storage:<id>`)
  await checkBranches(sql, chatId, message.parts)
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
  if (stored) await indexBranches(sql, chatId, id, at, message.parts)
  return { id: kept.id, chatId: kept.chat_id, stored }
}

const dataOf = (parts, name) => parts.filter((p) => p.type === `data-${name}`).map((p) => p.data)
/** Before any write: a branch's parent and a state's branch must be branches of THIS chat; an id is never taken over from another. */
async function checkBranches(sql, chatId, parts) {
  for (const b of dataOf(parts, 'branch')) {
    const [same] = await sql('SELECT chat_id FROM chat_branches WHERE id = ?', [b.id])
    if (same && same.chat_id !== chatId) fail(`branch ${b.id} belongs to another chat`)
    if (b.parent !== null) {
      const [p] = await sql('SELECT chat_id FROM chat_branches WHERE id = ?', [b.parent])
      if (!p || p.chat_id !== chatId) fail(`the parent ${b.parent} is not a branch of chat ${chatId}`)
    }
  }
  for (const st of dataOf(parts, 'branch-state')) {
    const [b] = await sql('SELECT chat_id FROM chat_branches WHERE id = ?', [st.branch])
    if (!b || b.chat_id !== chatId) fail(`no branch ${st.branch} in chat ${chatId}`)
  }
}

/** The branches' index from one message's parts — one statement each; a state older than the index's is never applied. */
async function indexBranches(sql, chatId, messageId, at, parts) {
  for (const b of dataOf(parts, 'branch')) {
    await sql(`INSERT INTO chat_branches (id, chat_id, parent, title, parties, message_id, at, state, state_at, reason)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'open', ?, NULL) ON CONFLICT(id) DO NOTHING`, [b.id, chatId, b.parent, b.title, JSON.stringify(b.parties), messageId, at, at])
  }
  for (const st of dataOf(parts, 'branch-state')) {
    await sql('UPDATE chat_branches SET state = ?, state_at = ?, reason = ? WHERE id = ? AND chat_id = ? AND state_at <= ?',
      [st.state, at, st.state === 'closed' ? st.reason : null, st.branch, chatId, at])
  }
}

/** The index of a chat (its branches and its files) rebuilt from the parts alone — the index has no truth of its own. */
export async function reindexChat(sql, chatId) {
  await sql('DELETE FROM chat_branches WHERE chat_id = ?', [chatId])
  const rows = await sql(`SELECT id, at, parts FROM chat_messages WHERE chat_id = ? AND parts LIKE '%"data-branch%' ORDER BY at, id`, [chatId])
  for (const r of rows) await indexBranches(sql, chatId, r.id, r.at, JSON.parse(r.parts))
  let files = 0
  for (const r of await sql('SELECT id FROM chat_messages WHERE chat_id = ?', [chatId])) files += await reindexFiles(sql, r.id)
  return { branches: (await sql('SELECT COUNT(*) AS n FROM chat_branches WHERE chat_id = ?', [chatId]))[0].n, files }
}

const SUBTREE = 'WITH RECURSIVE sub(id) AS (SELECT ? UNION ALL SELECT b.id FROM chat_branches b JOIN sub ON b.parent = sub.id) SELECT id FROM sub'
const firstLine = (t) => String(t ?? '').split('\n').find((l) => l.trim())?.trim().slice(0, 160) ?? ''

/** The tiles of one level (Roma 1151), the freshest first: each branch with its state, its date and reason, the last moment of its whole subtree and the
 *  first line of its newest message — what the chat holds, nothing composed. `parent` null — the trunk's level. */
export async function branchesOf(sql, chatId, parent = null) {
  const rows = await sql('SELECT * FROM chat_branches WHERE chat_id = ? AND parent IS ? ORDER BY at, id', [chatId, parent])
  const out = []
  for (const b of rows) {
    const [last] = await sql(`SELECT at, text FROM chat_messages WHERE chat_id = ? AND branch IN (${SUBTREE}) ORDER BY at DESC, id DESC LIMIT 1`, [chatId, b.id])
    const [kids] = await sql('SELECT COUNT(*) AS n FROM chat_branches WHERE parent = ?', [b.id])
    out.push({ id: b.id, title: b.title, parties: JSON.parse(b.parties), parent: b.parent, state: b.state, stateAt: b.state_at, reason: b.reason,
      openedAt: b.at, lastAt: last?.at ?? b.at, lastLine: firstLine(last?.text), branches: kids.n })
  }
  // the freshest first, as every level of Projects (the mock r1: «Вася · 14 дек 15:30» above «Петя · 14 дек»)
  return out.sort((a, b) => b.lastAt - a.lastAt || (a.id < b.id ? -1 : 1))
}

export async function getBranch(sql, id) {
  const [b] = await sql('SELECT * FROM chat_branches WHERE id = ?', [id])
  return b ? { id: b.id, chatId: b.chat_id, title: b.title, parties: JSON.parse(b.parties), parent: b.parent, state: b.state, stateAt: b.state_at, reason: b.reason } : null
}

export async function getMessage(sql, id) {
  const [r] = await sql('SELECT * FROM chat_messages WHERE id = ?', [id])
  return r ? messageOf(r) : null
}

const STANDING = `chat_id = ? AND role = 'assistant' AND tg_chat IS NOT NULL AND metadata LIKE '%"card":true%' AND metadata NOT LIKE '%"cardGone":%'`
/** 971-4: a matter's last card in Telegram — the newest answer kept with its Telegram id and `metadata.card` — to show its new cover. */
export async function lastCard(sql, chatId) {
  if (!isId(chatId)) return null
  await ensureChatTables(sql)
  const [r] = await sql(`SELECT * FROM chat_messages WHERE ${STANDING} ORDER BY at DESC, id DESC LIMIT 1`, [chatId])
  return r ? messageOf(r) : null
}
/** 972-7: the matter's cards that still stand in one Telegram chat, the oldest first — the answer itself always stays in the talk. */
export async function standingCards(sql, chatId, tgChat) {
  if (!isId(chatId) || !Number.isSafeInteger(Number(tgChat))) return []
  await ensureChatTables(sql)
  return (await sql(`SELECT * FROM chat_messages WHERE ${STANDING} AND tg_chat = ? ORDER BY at, id`, [chatId, Number(tgChat)])).map(messageOf)
}
/** 983-7: the state of a build's card kept on its message — the card is edited in place, its state rides with it. */
export async function markCardBuild(sql, id, build) {
  const [r] = await sql('SELECT metadata FROM chat_messages WHERE id = ?', [id])
  if (!r) return false
  await sql('UPDATE chat_messages SET metadata = ? WHERE id = ?', [JSON.stringify({ ...(r.metadata ? JSON.parse(r.metadata) : {}), build }), id])
  return true
}
/**
 * core step 1015, part 3: a reply to a letter that waits for the person's «да» is kept with its message (`metadata.draft`, `lib/mail/reply.mjs`). `from` — the state it must still have: of two presses at once one changes it and the other hears
 * `false`. The words of the message go with it when they are given. → whether it is changed
 */
export async function markDraft(sql, id, draft, { from }) {
  const [r] = await sql('SELECT metadata FROM chat_messages WHERE id = ?', [id]), had = r?.metadata ? JSON.parse(r.metadata) : null
  if (!had?.draft || had.draft.state !== from) return false
  const next = JSON.stringify({ ...had, draft: { ...draft, turn: randomBytes(4).toString('hex') } })
  await sql('UPDATE chat_messages SET metadata = ? WHERE id = ? AND metadata = ?', [next, id, r.metadata])
  return (await sql('SELECT metadata FROM chat_messages WHERE id = ?', [id]))[0]?.metadata === next
}
/** The drafts in these states, the newest first, each with its `chatId`; `chat` — of one talk alone. */
export async function draftsIn(sql, states, { chat = null, limit = 50 } = {}) {
  await ensureChatTables(sql)
  const rows = await sql(`SELECT * FROM chat_messages WHERE ${chat ? 'chat_id = ? AND ' : ''}metadata LIKE '%"draft":{%' ORDER BY at DESC, id DESC LIMIT 200`, chat ? [chat] : [])
  return rows.map((r) => ({ ...messageOf(r), chatId: r.chat_id })).filter((m) => states.includes(m.metadata.draft?.state)).slice(0, limit)
}
/** 972-7: the card of this message left the Telegram chat — `how`: deleted · folded (older than a bot may delete) · missing. */
export async function markCardGone(sql, id, how) {
  if (!['deleted', 'folded', 'missing'].includes(how)) fail(`a card is gone by: deleted, folded, missing — not «${how}»`)
  const [r] = await sql('SELECT metadata FROM chat_messages WHERE id = ?', [id])
  if (!r) return false
  await sql('UPDATE chat_messages SET metadata = ? WHERE id = ?', [JSON.stringify({ ...(r.metadata ? JSON.parse(r.metadata) : {}), cardGone: how }), id])
  return true
}

/**
 * core step 993-15 (Roma, 2026-12-21, Telegram 3524: «в случае если пользователь завершил интерактивное действие текст сообщать кнопки
 * удалять»): a message's parts replaced WHOLE, never part by part — a question that was answered keeps the words of its outcome and
 * loses its buttons, in the store as in Telegram. Checked by the AI SDK like a new message; its file index rebuilt. A message that holds
 * branches is never rewritten (their index reads its parts). → whether a message changed
 */
export async function replaceParts(sql, id, parts) {
  if (!isId(id)) fail(`a message id is letters, digits, _ or -, at most 64: «${id}»`)
  const [r] = await sql('SELECT id, role, parts FROM chat_messages WHERE id = ?', [id])
  if (!r) return false
  const branched = (list) => list.some((p) => p.type === 'data-branch' || p.type === 'data-branch-state')
  if (branched(JSON.parse(r.parts)) || branched(Array.isArray(parts) ? parts : [])) fail(`message ${id}: a message with branches is never rewritten`)
  const checked = await safeValidateUIMessages({ messages: [{ id, role: r.role, parts }], dataSchemas: DATA_SCHEMAS })
  if (!checked.success) fail(`not a UIMessage of the AI SDK — ${String(checked.error?.message ?? checked.error).split('\n')[0].slice(0, 300)}`)
  const json = JSON.stringify(parts)
  if (Buffer.byteLength(json) > MAX_PARTS_BYTES) fail(`the parts weigh ${Buffer.byteLength(json)} bytes, at most ${MAX_PARTS_BYTES}`)
  await sql('UPDATE chat_messages SET parts = ?, text = ? WHERE id = ?', [json, textOf(parts), id])
  await reindexFiles(sql, id)
  return true
}

/** 993-15: the messages that put one question to the person (their `metadata.ask`, the question's id) — the place question's own
 *  messages, the newest first, rewritten when it is answered. */
export async function messagesOfAsk(sql, ask) {
  if (!/^[a-z0-9]{8,40}$/.test(String(ask ?? ''))) return []
  await ensureChatTables(sql)
  return (await sql('SELECT * FROM chat_messages WHERE metadata LIKE ? ORDER BY at DESC, id DESC LIMIT 10', [`%"ask":"${ask}"%`])).map(messageOf)
}

/** core step 993-11-4: the questions of ONE chat that still hold their keys (`metadata.ask` and a `data-buttons` part), the newest first —
 *  a new question of the same kind takes the place of the older one, and a talk never asks the same thing twice. */
export async function openAsksOf(sql, chatId) {
  if (!isId(chatId)) return []
  await ensureChatTables(sql)
  return (await sql(`SELECT * FROM chat_messages WHERE chat_id = ? AND metadata LIKE '%"ask":"%' AND parts LIKE '%"data-buttons"%' ORDER BY at DESC, id DESC LIMIT 20`, [chatId])).map(messageOf)
}

/**
 * core step 1016 (Roma, 2026-12-26, Telegram 4778: «голосом даю команду закрыть … все равно требует даже эти кнопки»): the person dealt with this matter — by a key, by words, by the voice. What stood in its chat before that
 * moment and asked them something loses its keys and keeps the deed (`metadata.settled`: `{ at, did, to? }`); its words stay as they were asked — the drawing makes a small card of it (`small-card.mjs`). The
 * matter's cards in the bot's chat keep the same deed as `cardSettled`: there the photo itself gives way to a thin one (`lib/projects/small-in-bot.mjs`). A matter that is over settles every question of it;
 * another hour or silence — only «is it still alive?» (`review`), and never the card of a build: that one still moves, or waits for «Выложить». Once: a deed that is kept is never written over. → how many messages
 */
export async function settleChat(sql, chatId, { at, did, to = null }) {
  if (!isId(chatId) || !Number.isSafeInteger(at)) return 0
  await ensureChatTables(sql)
  const over = did === 'closed' || did === 'cancelled', deed = { at, did, ...(to ? { to } : {}) }
  const asks = await sql(`SELECT id, parts, metadata FROM chat_messages WHERE chat_id = ? AND at < ? AND metadata LIKE '%"ask":"%'${over ? '' : ` AND metadata LIKE '%"review":"%'`} AND metadata NOT LIKE '%"settled":%' AND parts LIKE '%"data-buttons"%'`, [chatId, at])
  const cards = await sql(`SELECT id, metadata FROM chat_messages WHERE ${STANDING} AND at < ? AND metadata NOT LIKE '%"cardSettled":%'${over ? '' : ` AND metadata NOT LIKE '%"build":{%'`}`, [chatId, at])
  for (const r of asks) await sql('UPDATE chat_messages SET parts = ?, metadata = ? WHERE id = ?', [JSON.stringify(JSON.parse(r.parts).filter((p) => p.type !== 'data-buttons')), JSON.stringify({ ...JSON.parse(r.metadata), settled: deed }), r.id])
  for (const r of cards) await sql('UPDATE chat_messages SET metadata = ? WHERE id = ?', [JSON.stringify({ ...JSON.parse(r.metadata), cardSettled: deed }), r.id])
  return asks.length + cards.length
}
/** Messages by their own ids, or by the beginning of one with `*` at its end (core step 1015, part 2: `mail-urgent-g101-*`), the newest first, each with its `chatId`. */
export async function messagesById(sql, ids) {
  const list = (Array.isArray(ids) ? ids : []).filter((id) => isId(String(id).replace(/\*$/, '')))
  if (!list.length) return []
  await ensureChatTables(sql)
  return (await sql(`SELECT * FROM chat_messages WHERE ${list.map(() => 'id GLOB ?').join(' OR ')} ORDER BY at DESC, id DESC LIMIT 50`, list)).map((r) => ({ ...messageOf(r), chatId: r.chat_id }))
}
/**
 * core step 1015, part 2: the same for single messages that belong to no matter — an urgent letter that was answered, a digest a newer one replaced. `ids` — their own, or the beginning of one with `*` at its end
 * (`mail-urgent-g101-*`). `only` 'bot' — the deed is kept as `cardSettled`: thin in the bot's chat alone, the talk of its day keeps it whole. `mail` — what else is known of it now, `small` — the thin card it is from now on. Once. → how many messages
 */
export async function settleMessages(sql, ids, deed, { only = null, mail = null, small = null } = {}) {
  const list = (Array.isArray(ids) ? ids : []).filter((id) => isId(String(id).replace(/\*$/, ''))), key = only === 'bot' ? 'cardSettled' : 'settled'
  if (!list.length || !Number.isSafeInteger(deed?.at)) return 0
  await ensureChatTables(sql)
  const rows = await sql(`SELECT id, parts, metadata FROM chat_messages WHERE (${list.map(() => 'id GLOB ?').join(' OR ')}) AND metadata IS NOT NULL AND metadata NOT LIKE '%"${key}":%'`, list)
  for (const r of rows) {
    const had = JSON.parse(r.metadata), parts = only === 'bot' ? r.parts : JSON.stringify(JSON.parse(r.parts).filter((p) => p.type !== 'data-buttons'))
    await sql('UPDATE chat_messages SET parts = ?, metadata = ? WHERE id = ?', [parts, JSON.stringify({ ...had, ...(mail ? { mail: { ...had.mail, ...mail } } : {}), ...(small ? { small } : {}), [key]: { at: deed.at, did: deed.did } }), r.id])
  }
  return rows.length
}
/** What the bot's own chat still shows as it was: cards and questions settled here whose Telegram message was not made small yet, the newest first. */
export async function owedSmall(sql, limit = 5) {
  await ensureChatTables(sql)
  return (await sql(`SELECT * FROM chat_messages WHERE tg_chat IS NOT NULL AND (metadata LIKE '%"cardSettled":%' OR metadata LIKE '%"settled":%') AND metadata NOT LIKE '%"cardGone":%' AND metadata NOT LIKE '%"botSmall":%' ORDER BY at DESC, id DESC LIMIT ?`, [limit])).map((r) => ({ ...messageOf(r), chatId: r.chat_id }))
}
/** Its message in the bot is `small` now, or will never be (`missing` — it is not there, `refused` — Telegram does not let it be changed): it is not asked about again; null — it is owed once more (its cover was drawn later). */
export async function markSmall(sql, id, how) {
  const [r] = await sql('SELECT metadata FROM chat_messages WHERE id = ?', [id])
  if (r) await sql('UPDATE chat_messages SET metadata = ? WHERE id = ?', [JSON.stringify({ ...(r.metadata ? JSON.parse(r.metadata) : {}), botSmall: how ?? undefined }), id])
}

/** Which chat and message a Telegram message became — the exact input of a reply or a button pressed under it. */
export async function chatOfTelegram(sql, tgChat, tgMsg) {
  const [r] = await sql('SELECT id, chat_id FROM chat_messages WHERE tg_chat = ? AND tg_msg = ?', [tgChat, tgMsg])
  return r ? { chatId: r.chat_id, messageId: r.id } : null
}

/**
 * A page of a chat, oldest first: the latest `limit` (default 10, at most 200), or `before` / `after` / `around` a message id; `branch`
 * given (an id, or null for the trunk) — that branch only; with `subtree: true` (968-D1) the branch and every sub-branch under it, at any
 * depth. `before` / `after` in the answer say whether older / newer messages remain.
 * @returns {Promise<{ messages: Array<{ id: string, role: string, parts: unknown[], metadata: Record<string, unknown> }>, before: boolean, after: boolean }>}
 */
export async function loadChat(sql, chatId, opts = {}) {
  const n = Math.min(Math.max(Number.isSafeInteger(opts.limit) ? opts.limit : 10, 1), 200)
  const where = !('branch' in opts) ? 'chat_id = ?' : opts.subtree && opts.branch ? `chat_id = ? AND branch IN (${SUBTREE})` : 'chat_id = ? AND branch IS ?'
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
/** 1011-12: a matter that is erased takes its talk along — its chat whole, and in every other chat what was said about it: the lines that carry its id and `words`, the person's own first words under their ids. The files in
 *  «Хранилище» are dropped by the caller, who holds their list (`lib/engine/erase.mjs`): a store that is silent now must not hold the rows. */
export async function eraseTalk(sql, { chat, words = [] }) {
  if (!isId(chat)) fail('eraseTalk takes a chat id')
  const about = await sql('SELECT id FROM chat_messages WHERE chat_id = ? OR (metadata LIKE ? AND json_extract(metadata, \'$.matter\') = ?)', [chat, `%"matter":"${chat}"%`, chat]), ids = [...new Set([...about.map((r) => r.id), ...words.filter(isId)])]
  for (const part of chunks(ids)) {
    await sql(`DELETE FROM chat_files WHERE message_id IN (${marks(part.length)})`, part)
    await sql(`DELETE FROM chat_messages WHERE id IN (${marks(part.length)})`, part)
  }
  await sql('DELETE FROM chat_branches WHERE chat_id = ?', [chat])
  await sql('DELETE FROM chat_chats WHERE id = ?', [chat])
  return ids.length
}
export async function deleteChat(sql, chatId, { dropFile } = {}) {
  const gone = await dropAndDelete(sql, (a) => `${a}.chat_id = ?`, [chatId], dropFile)
  await sql('DELETE FROM chat_branches WHERE chat_id = ?', [chatId])
  await sql('DELETE FROM chat_chats WHERE id = ?', [chatId])
  return gone
}
