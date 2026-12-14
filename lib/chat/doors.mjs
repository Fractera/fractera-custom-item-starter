// THE CHAT'S DOORS WITHOUT NEXT (node step 968-A3): what `app/api/chat` (the core, this element's own key) and the Mini App's
// `tg/api/chat` (its admin) answer — `{ status, body }`, tested with a real SQLite in `doors.test.mjs`. The routes only check who
// calls and turn JSON in and out; the author of the Mini App's words comes from the session, never from the body.
import { chatOfTelegram, isId, loadChat, saveMessage } from './store.mjs'

const bad = (error) => ({ status: 400, body: { ok: false, error } })
const MAX_TEXT = 4096

/**
 * GET: `chat` + one of `around` / `before` / `after` + `limit` (1…200) + `branch=<id>` or `trunk=1`; or `tg_chat` + `tg_msg` — which
 * chat and message a Telegram message became.
 * @param {(text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>} sql
 * @param {Record<string, string>} q
 */
export async function pageOf(sql, q) {
  if (q.tg_chat !== undefined || q.tg_msg !== undefined) {
    const chat = Number(q.tg_chat)
    const msg = Number(q.tg_msg)
    if (!Number.isSafeInteger(chat) || !Number.isSafeInteger(msg)) return bad('tg_chat and tg_msg are two integers of Telegram')
    const found = await chatOfTelegram(sql, chat, msg)
    return found ? { status: 200, body: { ok: true, ...found } } : { status: 404, body: { ok: false, error: 'not-kept' } }
  }
  if (!isId(q.chat)) return bad('chat is letters, digits, _ or -, at most 64')
  /** @type {Record<string, unknown>} */
  const opts = {}
  for (const k of ['around', 'before', 'after']) {
    if (q[k] === undefined) continue
    if (!isId(q[k])) return bad(`${k} is a message id`)
    opts[k] = q[k]
  }
  if (Object.keys(opts).length > 1) return bad('one of around, before, after')
  if (q.limit !== undefined) {
    const n = Number(q.limit)
    if (!Number.isSafeInteger(n) || n < 1 || n > 200) return bad('limit is 1…200')
    opts.limit = n
  }
  if (q.trunk === '1') opts.branch = null
  else if (q.branch !== undefined) {
    if (!isId(q.branch)) return bad('branch is the id of a branch event')
    opts.branch = q.branch
  }
  try {
    return { status: 200, body: { ok: true, chat: q.chat, ...(await loadChat(sql, q.chat, opts)) } }
  } catch (e) {
    if (/is not in chat/.test(String(e?.message))) return { status: 404, body: { ok: false, error: 'not-in-chat' } }
    throw e
  }
}

/**
 * POST of the Mini App: the person's words into a chat — body `{ text, branch?, replyTo? }`, the author `person:<their id>`.
 * @param {(text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>} sql
 * @param {string} chatId
 * @param {{ text?: unknown, branch?: unknown, replyTo?: unknown } | null} body
 * @param {string} personId
 */
export async function inputOf(sql, chatId, body, personId) {
  if (!isId(chatId)) return bad('chat is letters, digits, _ or -, at most 64')
  const text = typeof body?.text === 'string' ? body.text.trim() : ''
  if (!text || text.length > MAX_TEXT) return bad(`text is 1…${MAX_TEXT} characters`)
  const person = String(personId ?? '').replace(/[^A-Za-z0-9_.-]/g, '_').slice(0, 64)
  if (!person) return { status: 401, body: { ok: false, error: 'no person' } }
  /** @type {Record<string, unknown>} */
  const metadata = { via: 'miniapp', author: `person:${person}` }
  if (body?.branch != null) metadata.branch = body.branch
  if (body?.replyTo != null) metadata.replyTo = body.replyTo
  try {
    return { status: 201, body: { ok: true, ...(await saveMessage(sql, chatId, { role: 'user', parts: [{ type: 'text', text }], metadata })) } }
  } catch (e) {
    if (/^chat store: /.test(String(e?.message))) return bad(String(e.message).replace(/^chat store: /, ''))
    throw e
  }
}
