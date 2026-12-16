// THE CHAT'S DOORS WITHOUT NEXT (node step 968-A3): what `app/api/chat` (the core, this element's own key) and the Mini App's
// `tg/api/chat` (its admin) answer — `{ status, body }`, tested with a real SQLite in `doors.test.mjs`. The routes only check who
// calls and turn JSON in and out; the author of the Mini App's words comes from the session, never from the body.
import { branchesOf, chatOfTelegram, getBranch, isId, loadChat, saveMessage, storageUrl } from './store.mjs'
import { byOf } from '../matters/choice.mjs'

const bad = (error) => ({ status: 400, body: { ok: false, error } })
const MAX_TEXT = 4096
/** 968-B3: what one message of the Mini App's field may carry — as the library's field sends it (data: URLs). */
const FILES_MAX = 6
const FILE_BYTES = 20 * 1024 * 1024
const DATA_URL = /^data:([a-z0-9][a-z0-9.+-]*\/[a-z0-9][a-z0-9.+-]*)(?:;[a-z0-9=._-]+)*;base64,([A-Za-z0-9+/=]+)$/i

/**
 * GET: `chat` + one of `around` / `before` / `after` + `limit` (1…200) + `branch=<id>` or `trunk=1`; or `tg_chat` + `tg_msg` — which
 * chat and message a Telegram message became.
 * @param {(text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>} sql
 * @param {Record<string, string>} q
 */
export async function pageOf(sql, q) {
  if (q.tiles === '1') return tilesOf(sql, q)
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
  if (q.subtree === '1') opts.subtree = true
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
 * @param {{ text?: unknown, branch?: unknown, replyTo?: unknown, files?: unknown, model?: unknown, effort?: unknown } | null} body
 * @param {string} personId
 * @param {{ storage?: { put: (bytes: Buffer, name: string, type: string) => Promise<string>, drop: (id: string) => Promise<boolean> } | null }} [opts]
 * @returns {Promise<{ status: number, body: Record<string, any>, files?: { type: string, mediaType: string, filename?: string, url: string }[] }>}
 */
export async function inputOf(sql, chatId, body, personId, { storage = null } = {}) {
  if (!isId(chatId)) return bad('chat is letters, digits, _ or -, at most 64')
  const text = typeof body?.text === 'string' ? body.text.trim() : ''
  const files = Array.isArray(body?.files) ? body.files : []
  if ((!text && !files.length) || text.length > MAX_TEXT) return bad(`text is 1…${MAX_TEXT} characters, or files without text`)
  if (files.length > FILES_MAX) return bad(`at most ${FILES_MAX} files in one message`)
  const person = String(personId ?? '').replace(/[^A-Za-z0-9_.-]/g, '_').slice(0, 64)
  if (!person) return { status: 401, body: { ok: false, error: 'no person' } }
  /** @type {Record<string, unknown>} */
  const metadata = { via: 'miniapp', author: `person:${person}` }
  if (body?.branch != null) metadata.branch = body.branch
  if (body?.replyTo != null) metadata.replyTo = body.replyTo
  // 968-B3: the model and effort the person chose in this matter — kept with their words, so the field opens on them next time
  for (const k of ['model', 'effort']) if (typeof body?.[k] === 'string' && /^[a-z]{2,12}$/.test(body[k])) metadata[k] = body[k]
  // 970-2: and who chose it — `person` only when they touched the picker (or kept their own choice), else the field's `default`
  if (metadata.model && byOf(body?.by)) metadata.by = body.by
  const put = []
  try {
    const parts = text ? [{ type: 'text', text }] : []
    for (const f of files) {
      const m = DATA_URL.exec(String(f?.url ?? ''))
      const bytes = m ? Buffer.from(m[2], 'base64') : null
      if (!bytes?.length) return await undo(bad('a file could not be read'))
      if (bytes.length > FILE_BYTES) return await undo(bad(`a file is larger than ${FILE_BYTES / 1024 / 1024} MB`))
      if (!storage) return await undo({ status: 503, body: { ok: false, error: 'this element has no «Хранилище» for files' } })
      const filename = String(f?.filename ?? 'file').replace(/[\\/\u0000-\u001f]/g, '_').slice(0, 120)
      const id = await storage.put(bytes, filename, m[1])
      put.push(id)
      parts.push({ type: 'file', mediaType: m[1], filename, url: storageUrl(id) })
    }
    const saved = await saveMessage(sql, chatId, { role: 'user', parts, metadata })
    return { status: 201, body: { ok: true, ...saved }, files: parts.filter((p) => p.type === 'file') }
  } catch (e) {
    if (/^chat store: /.test(String(e?.message))) return undo(bad(String(e.message).replace(/^chat store: /, '')))
    await undo(null)
    throw e
  }
  /** A refusal after an upload takes its files back — nothing of a refused message stays in «Хранилище». */
  async function undo(answer) {
    for (const id of put) await storage?.drop(id).catch(() => false)
    return answer
  }
}

/**
 * 968-D1/D2 — GET `chat` + `tiles=1` [+ `parent=<branch>`]: the branches of one level (state, date, reason, the subtree's last moment and
 * line) and, under a branch, that branch itself with its path of titles up to the trunk — what the Mini App's matter screen draws.
 * @param {(text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>} sql
 * @param {Record<string, string>} q
 */
async function tilesOf(sql, q) {
  if (!isId(q.chat)) return bad('chat is letters, digits, _ or -, at most 64')
  const parent = q.parent === undefined || q.parent === '' ? null : q.parent
  if (parent !== null && !isId(parent)) return bad('parent is the id of a branch')
  let here = null
  if (parent !== null) {
    const b = await getBranch(sql, parent)
    if (!b || b.chatId !== q.chat) return { status: 404, body: { ok: false, error: 'no-branch' } }
    const path = []
    for (let up = b.parent, n = 0; up && n < 64; n++) { const a = await getBranch(sql, up); if (!a) break; path.unshift({ id: a.id, title: a.title }); up = a.parent }
    here = { ...b, path }
  }
  return { status: 200, body: { ok: true, chat: q.chat, here, tiles: await branchesOf(sql, q.chat, parent) } }
}

/**
 * 968-D2 — POST of the Mini App: the person closes or reopens a branch (Roma 1151) — body `{ state: 'closed' | 'open', branch, reason? }`,
 * one message of that branch, author `person:<their id>`; the branch must be this chat's.
 * @param {(text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>} sql
 * @param {string} chatId
 * @param {{ state?: unknown, branch?: unknown, reason?: unknown } | null} body
 * @param {string} personId
 */
export async function stateOf(sql, chatId, body, personId) {
  if (!isId(chatId)) return bad('chat is letters, digits, _ or -, at most 64')
  if (body?.state !== 'closed' && body?.state !== 'open') return bad('state is closed or open')
  if (!isId(body?.branch)) return bad('branch is the id of a branch')
  const reason = body.state === 'closed' && typeof body.reason === 'string' && body.reason.trim() ? body.reason.trim().slice(0, 400) : null
  const person = String(personId ?? '').replace(/[^A-Za-z0-9_.-]/g, '_').slice(0, 64)
  if (!person) return { status: 401, body: { ok: false, error: 'no person' } }
  try {
    const saved = await saveMessage(sql, chatId, { role: 'user', parts: [{ type: 'data-branch-state', data: { branch: body.branch, state: body.state, reason } }],
      metadata: { via: 'miniapp', author: `person:${person}`, branch: body.branch } })
    return { status: 201, body: { ok: true, ...saved } }
  } catch (e) {
    if (/^chat store: /.test(String(e?.message))) return bad(String(e.message).replace(/^chat store: /, ''))
    throw e
  }
}
