// THE MATTER'S DISPATCHER (node step 968-C2; Roma, 2026-12-14, Telegram 1121 — the law of both instructions: «a matter's work runs in that
// matter's own session … the element's interactive agent, the one its person talks to, is never interrupted by them»).
// What falls due in a matter — its clock entry, the person's words in its chat, a runnable step — goes to that matter's OWN executor: the
// core's door `/api/agents/matter` starts a headless run of this element's agent with the matter's conversation (its uuid kept with the
// chat, `sessionOf`), or queues it behind the run in flight (one slot per element). The face never sees it.
// 🔒 Code speaks only to its own agent: the door takes this element's own key and starts only this element's runs.
import { coreUrlOf } from '../neighbour.mjs'
import { sessionOf } from '../chat/store.mjs'
import { ensureChatTables } from '../chat/tables.mjs'
import { botOf } from '../projects/telegram.mjs'

export const WHY = ['clock', 'words', 'step']

/**
 * Hand a matter's work to its executor → `{ ok, started }` | `{ ok, queued: n }` | `{ ok: false, reason, noDoor? }` (the reason in words).
 * @param {(text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>} sql
 * @param {{ chat: string, title?: string, text: string, why: string, model?: string | null, effort?: string | null }} job
 * @param {{ env?: Record<string, string | undefined>, fetchImpl?: typeof fetch }} [io]
 * @returns {Promise<{ ok: boolean, started?: boolean, queued?: number, reason?: string, noDoor?: boolean }>}
 */
export async function runMatter(sql, { chat, title = '', text, why, model = null, effort = null }, { env = process.env, fetchImpl = fetch } = {}) {
  if (!WHY.includes(why)) return { ok: false, reason: `why is one of ${WHY.join(', ')}` }
  const core = coreUrlOf(env)
  const key = String(env.SETTINGS_SECRET ?? '').trim()
  if (!core) return { ok: false, reason: 'the core\'s address is unknown (NODE_DOMAIN_FILE → logs/runtime.json)' }
  if (!key) return { ok: false, reason: 'no node key (SETTINGS_SECRET)' }
  let session
  try { session = await sessionOf(sql, chat) } catch (e) { return { ok: false, reason: String(e?.message ?? e) } }
  try {
    const r = await fetchImpl(`${core}/api/agents/matter`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-node-key': key },
      body: JSON.stringify({ chat, session, title, text, why, model, effort }),
      signal: AbortSignal.timeout(15_000),
    })
    const b = await r.json().catch(() => ({}))
    // a core older than 968-C1 has no such door: the caller chooses its old road (an alarm must never be lost)
    if (r.status === 404 && !b?.reason) return { ok: false, noDoor: true, reason: 'this node\'s core has no matter executor yet — it needs an update' }
    if (!b?.ok) return { ok: false, reason: String(b?.reason ?? `the core answered ${r.status}`) }
    return b.started ? { ok: true, started: true } : { ok: true, queued: Number(b.queued) || 1 }
  } catch (e) {
    return { ok: false, reason: `the core did not answer: ${e?.message ?? e}` }
  }
}

/**
 * Where the executor answers in Telegram. 🔒 NEVER «the first one the bot admitted» (found before the first live run, 2026-12-15: a bot
 * with two people, the matter's person second — a private answer would have gone to the other). The one who wrote (`writer`, the Telegram
 * id of the Mini App's signed ticket), only while the bot admits them; nobody known — the bot's only person, else null: the answer
 * then stays in the matter's talk.
 * @param {string | null | undefined} writer
 * @param {Record<string, string | undefined>} [env]
 * @returns {string | null}
 */
export function personChat(writer, env = process.env) {
  const allowed = botOf(env)?.allowed ?? []
  if (writer) return allowed.includes(String(writer)) ? String(writer) : null
  return allowed.length === 1 ? allowed[0] : null
}

/**
 * Whose matter a clock speaks to: the person who wrote last in its talk — from Telegram (the chat) or the Mini App (`telegram-<id>`).
 * @param {(text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>} sql
 * @param {string} chat
 * @param {Record<string, string | undefined>} [env]
 * @returns {Promise<string | null>}
 */
export async function matterPerson(sql, chat, env = process.env) {
  await ensureChatTables(sql)
  const rows = await sql("SELECT author, tg_chat FROM chat_messages WHERE chat_id = ? AND author LIKE 'person:%' ORDER BY at DESC, id DESC LIMIT 1", [chat])
  const r = rows[0]
  const writer = r ? (r.tg_chat != null ? String(r.tg_chat) : /^person:telegram-(\d{1,20})$/.exec(String(r.author))?.[1] ?? null) : null
  return personChat(writer, env)
}

/**
 * The run's task when the person wrote in the matter's chat (the Mini App): their words as they are and the files beside them.
 * @param {{ chat: string, message: string, text: string, files?: { filename?: string, mediaType: string }[], branch?: string | null, tg?: string | null }} words
 * @returns {string}
 */
export function wordsTask({ chat, message, text, files = [], branch = null, tg = null }) {
  // the kept message holds its text first, then its files — the command that opens each one before anything is said about it
  const att = files.length ? ` With ${files.length} file(s), look at each before you answer: ${files.map((f, i) => `${f.filename ?? 'file'} (${f.mediaType}) — npm run chat -- file --message ${message} --idx ${i + (text ? 1 : 0)}`).join('; ')}.` : ''
  return `The person wrote in this matter's chat (the Mini App), message ${message}${branch ? ` in the branch ${branch}` : ''}: «${text || '(only files)'}».${att} ` +
    `Answer them: ${tg ? `npm run projects -- reply "<your answer>" --chat ${tg} --open ${chat}` : `only in this talk, no Telegram — npm run chat -- save --chat ${chat} --via node --author executor --role assistant${branch ? ` --branch ${branch}` : ''} --text "<your answer>"`}.`
}
