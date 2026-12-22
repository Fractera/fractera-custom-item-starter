// THE MORNING REVIEW'S ONE QUESTION (node step 989-14; Roma, 2026-12-19, Telegram 3013: «спросить задачи которые надо бы закрыть … задачи
// на сегодня и это один вопрос»). The secretary's run asks the person ONCE: one card through the core's notice door (node step 989-9) —
// a row per matter «✅ Выполнено · 💬 <title>»; a tap closes that matter (the door «Выполнено», 989-11: on a check it closes the matter),
// no model at the tap. An older core does not deliver it — then the element's own bot sends the question with a button per matter.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { coreUrlOf } from '../neighbour.mjs'
import { entryOf } from '../cron/pen.mjs'
import { MINUTE_FILES_MAX, fileHref, isCheck, isQuiet } from './clock.mjs'
import { getThread } from './threads.mjs'

const CLOSED = new Set(['done', 'cancelled'])
const MAIN_MAX = 1500
const clip = (s, n) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t }

/** The matters of the question as the core's notice carries them: each open file and the entry its tap closes it by — its latest check
 *  that is on (the morning's, or the one the safety line armed after it), else its next entry. Closed, quiet or entry-less files are left
 *  out; at most MINUTE_FILES_MAX. 993-2: what is left out comes back too, each with why — the agent never guesses (Roma 3179: the card
 *  said «два дела» over one button, the quiet one dropped in silence).
 *  @returns {Promise<{ files: Array<{ thread: string, entry: string, step: null, title: string, href: string }>, dropped: Array<{ id: string, title: string | null, why: 'not-found' | 'closed' | 'quiet' | 'no-time' | 'limit' }> }>} */
export async function askPlan(sql, plan, ids, lang) {
  const files = []
  const dropped = []
  for (const id of [...new Set(ids)]) {
    const file = await getThread(sql, id)
    if (!file) { dropped.push({ id, title: null, why: 'not-found' }); continue }
    const title = clip(file.title, 120)
    if (CLOSED.has(file.state)) { dropped.push({ id, title, why: 'closed' }); continue }
    if (isQuiet(file)) { dropped.push({ id, title, why: 'quiet' }); continue }
    const checks = plan.schedules.filter((s) => s.thread === file.id && isCheck(s) && s.enabled !== false)
      .sort((a, b) => String(a.saidAt ?? '').localeCompare(String(b.saidAt ?? '')))
    const entry = checks.at(-1) ?? entryOf(plan, file.next_entry)
    if (!entry) { dropped.push({ id, title, why: 'no-time' }); continue }
    if (files.length >= MINUTE_FILES_MAX) { dropped.push({ id, title, why: 'limit' }); continue }
    files.push({ thread: file.id, entry: entry.id, step: null, title, href: fileHref(file, lang) })
  }
  return { files, dropped }
}

/** The matters of the question alone (989-14's callers). */
export async function filesForAsk(sql, plan, ids, lang) {
  return (await askPlan(sql, plan, ids, lang)).files
}

// 993-2: the question is the code's, by the number of buttons, in the form Roma approved on the stills (3111: «⏰ 08:05 · Эти два дела ещё
// живы?»): the agent's own words can never say «два» over one button. Russian counts 2–4 in words and «дел» from five; English the same.
const RU_FEW = { 2: 'два', 3: 'три', 4: 'четыре' }
const EN_FEW = { 2: 'two', 3: 'three', 4: 'four' }
/** The one question of the card for `n` matters, in the person's language (Russian or English; another language gets English). */
export function askQuestion(n, lang = 'ru') {
  const k = Math.max(1, Math.floor(Number(n) || 1))
  if (String(lang).split('-')[0] === 'ru') {
    if (k === 1) return 'Это дело ещё живо?'
    return `Эти ${RU_FEW[k] ?? k} ${k <= 4 ? 'дела' : 'дел'} ещё живы?`
  }
  return k === 1 ? 'Is this matter still alive?' : `Are these ${EN_FEW[k] ?? k} matters still alive?`
}

/** This element's id — its passport's, as `lib/cron/wake.ts` reads it. */
export function selfId(dir) {
  try {
    const p = JSON.parse(readFileSync(join(dir, 'OWN-SERVICE-PROPS', 'OWN-SERVICE-PROPS.json'), 'utf8'))
    return typeof p.id === 'string' && p.id.trim() ? p.id.trim() : null
  } catch { return null }
}

/** The body the core's notice door takes for the question (pure): the main chat gets the question and the titles. */
export function askBody({ from, question, files }) {
  const main = [question, ...files.map((f) => `• «${f.title}»`)].join('\n').slice(0, MAIN_MAX)
  return { from, kind: 'reminder', text: main, ownBot: false, own: { text: question, files, ask: true } }
}

/** Ask through the core → { ok, own, id, detail }; `own` — the copies the core delivered in this element's chat, null from an older core;
 *  `id` (core step 993-11-4) — the notice's id, by which the question kept in each matter's chat is settled; null from an older core. */
export async function askCore({ from, question, files }, { env = process.env, fetchImpl = fetch } = {}) {
  const core = coreUrlOf(env)
  const key = String(env.SETTINGS_SECRET ?? '').trim()
  if (!core || !key || !from) return { ok: false, own: null, id: null, detail: 'the core\'s address, the node key or this element\'s id is missing' }
  try {
    const r = await fetchImpl(`${core}/api/node/notice`, {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-node-key': key },
      body: JSON.stringify(askBody({ from, question, files })), signal: AbortSignal.timeout(20_000),
    })
    const b = await r.json().catch(() => ({}))
    const own = Number.isInteger(b.own) ? b.own : null
    const id = typeof b.id === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(b.id) ? b.id : null
    return { ok: Boolean(b.ok), own, id, detail: b.ok ? `main chat: ${b.detail ?? 'sent'}` : `the core answered ${r.status}: ${b.reason ?? b.detail ?? 'no reason'}` }
  } catch (e) {
    return { ok: false, own: null, id: null, detail: `the core did not answer: ${e?.message ?? e}` }
  }
}

/** 990-3: the person decided about a matter of the secretary's question in the Mini App (its «Закрыть» or «Отложить») — ask the core to
 *  look at that question's card now and rewrite it (`{ from, settle }` at its notice door) → { ok, settled, detail }. Best effort: a silent
 *  or older core leaves the card to the follow (989-12), never an error for the person. */
export async function settleCore({ from, notice }, { env = process.env, fetchImpl = fetch } = {}) {
  const core = coreUrlOf(env)
  const key = String(env.SETTINGS_SECRET ?? '').trim()
  if (!core || !key || !from || typeof notice !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(notice)) return { ok: false, settled: 0, detail: 'no core, key, id or notice' }
  try {
    const r = await fetchImpl(`${core}/api/node/notice`, {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-node-key': key },
      body: JSON.stringify({ from, settle: notice }), signal: AbortSignal.timeout(15_000),
    })
    const b = await r.json().catch(() => ({}))
    return { ok: Boolean(b.ok), settled: Number.isInteger(b.settled) ? b.settled : 0, detail: b.ok ? 'settled' : `the core answered ${r.status}: ${b.reason ?? 'no reason'}` }
  } catch (e) {
    return { ok: false, settled: 0, detail: `the core did not answer: ${e?.message ?? e}` }
  }
}
