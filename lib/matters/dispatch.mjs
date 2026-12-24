// THE MATTER'S DISPATCHER (node step 968-C2; Roma, 2026-12-14, Telegram 1121 — the law of both instructions: «a matter's work runs in that
// matter's own session … the element's interactive agent, the one its person talks to, is never interrupted by them»).
// What falls due in a matter — its clock entry, the person's words in its chat, a runnable step — goes to that matter's OWN executor: the
// core's door `/api/agents/matter` starts a headless run of this element's agent with the matter's conversation (its uuid kept with the
// chat, `sessionOf`), or queues it behind the run in flight (one slot per element). The face never sees it.
// 🔒 Code speaks only to its own agent: the door takes this element's own key and starts only this element's runs.
import { coreUrlOf } from '../neighbour.mjs'
import { withNow } from './matter-now.mjs'
import { loadChat, sessionOf } from '../chat/store.mjs'
import { ensureChatTables } from '../chat/tables.mjs'
import { botOf } from '../projects/telegram.mjs'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { getNode } from '../projects/threads.mjs'
import { EFFORTS, RUN_BY, lastChoice } from './choice.mjs'

// 993-16 (the owner of the node, 2026-12-21, Telegram 3546, 3548): a job whose volume or autonomy would spend the subscription the rest
// of the node lives on is a hand of its own, designed first as a matter of the section «Разработка элементов». The section IS the type —
// no flag, no column: such a matter always runs on Opus with the maximum effort (`routing.json` → `element`; the person's own Opus effort
// wins), and its task asks for the design and `need`, never a build into this element.
export const ELEMENT_SECTION = 'elements'
const fromRoot = (...p) => join(process.cwd(), ...p)
const readJson = (file) => { try { return JSON.parse(readFileSync(file, 'utf8')) } catch { return null } }

/** The groups of the section «Разработка элементов» in the Mini App's catalog (an element without it — none). */
export function elementGroups(catalog = readJson(fromRoot('app', '[lang]', '(protectedLayer)', 'tg', '_data', 'projects.json'))) {
  const s = (catalog?.sections ?? []).find((x) => x.slug === ELEMENT_SECTION)
  return new Set((s?.groups ?? []).map((g) => g.slug))
}

/** Is this matter (a file of Projects) one of «Разработка элементов»? Anything unreadable — no. */
export async function isElementMatter(sql, chat, groups = elementGroups()) {
  if (!groups.size) return false
  try { return groups.has(String((await getNode(sql, chat))?.project ?? '').split('/')[0]) } catch { return false }
}

/** The run's model for such a matter: the person's own Opus effort, or the policy's row (Opus, max). Pure. */
export function elementRoute({ model = null, effort = null, by = null } = {}, row = readJson(fromRoot('lib', 'matters', 'routing.json'))?.element) {
  if (by === 'person' && model === 'opus' && EFFORTS.includes(effort)) return { model, effort, by }
  return { model: 'opus', effort: EFFORTS.includes(row?.effort) ? row.effort : 'max', by: 'router' }
}

/** What such a run is asked beside its own task. Pure. */
export const elementTask = () => 'This matter is «разработка элемента»: the job needs a hand of its own with its own subscription. Design ' +
  'it — read `.claude/skills/own-service-props-skills/skills/shape-the-need/SKILL.md` (force 5, «the fuel») and ' +
  '`.claude/skills/own-service-props-skills/skills/need-capability/SKILL.md`; write what it does and for whom, its rhythm, its doors (API) ' +
  'and data, and why it needs its own subscription, as an artifact (`npm run projects -- artifact`); then `npm run need -- "<the element ' +
  'in one sentence>" --use "<what this matter needs it for>"`. Never build it into this element and never edit this element\'s code.'

// 971-4: `cover` — the matter's cover is drawn in a run of its own with no conversation: it never resumes nor writes the matter's talk
export const WHY = ['clock', 'words', 'step', 'cover']

/**
 * Hand a matter's work to its executor → `{ ok, started }` | `{ ok, queued: n }` | `{ ok: false, reason, noDoor? }` (the reason in words).
 * @param {(text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>} sql
 * @param {{ chat: string, title?: string, text: string, why: string, model?: string | null, effort?: string | null, by?: string | null, kind?: string | null,
 *   said?: string | null, recent?: string[] | null }} job — said, recent (core step 993-10 item 11): the person's own words and the lines before
 *   them, for the node's ears beside the run, never for its executor; an older core ignores both
 * @param {{ env?: Record<string, string | undefined>, fetchImpl?: typeof fetch }} [io]
 * @returns {Promise<{ ok: boolean, started?: boolean, queued?: number, reason?: string, noDoor?: boolean }>}
 */
export async function runMatter(sql, { chat, title = '', text, why, model = null, effort = null, by = null, kind = null, said = null, recent = null }, { env = process.env, fetchImpl = fetch, groups = undefined } = {}) {
  if (!WHY.includes(why)) return { ok: false, reason: `why is one of ${WHY.join(', ')}` }
  // 993-10 item 8: the matter at this minute (its brief, the last lines of its talk) rides the task right after the run's own words —
  // the executor's first tool turn is gone; a cover needs none, and a silent database leaves the task as it was
  if (why !== 'cover') text = await withNow(sql, chat, text)
  // 993-16: a matter of «Разработка элементов» — Opus max and the design's task, whichever road brought the run (feed, press, clock, chat)
  if (why !== 'cover' && await isElementMatter(sql, chat, groups)) {
    ({ model, effort, by } = elementRoute({ model, effort, by }))
    kind = 'element'
    text = `${text}\n\n${elementTask()}`
  }
  const own = why === 'words' && typeof said === 'string' ? said.trim() : ''
  const ears = own ? { said: own, ...(Array.isArray(recent) && recent.length ? { recent } : {}) } : {}
  const core = coreUrlOf(env)
  const key = String(env.SETTINGS_SECRET ?? '').trim()
  if (!core) return { ok: false, reason: 'the core\'s address is unknown (NODE_DOMAIN_FILE → logs/runtime.json)' }
  if (!key) return { ok: false, reason: 'no node key (SETTINGS_SECRET)' }
  let session = null
  if (why !== 'cover') try { session = await sessionOf(sql, chat) } catch (e) { return { ok: false, reason: String(e?.message ?? e) } }
  try {
    const r = await fetchImpl(`${core}/api/agents/matter`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-node-key': key },
      // 970-2: who chose the model travels with it, 970-3: and the kind of work the router named — the core's ledger keeps it, the router (970-3) never overrides `person`
      body: JSON.stringify({ chat, session, title, text, why, model, effort, ...(model && RUN_BY.includes(by) ? { by } : {}), ...(typeof kind === 'string' && /^[a-z]{2,12}$/.test(kind) ? { kind } : {}), ...ears }),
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
 * Core step 993-10 item 11: the last lines of the talk before the person's message, oldest first — «person: …» / «matter: …» — for the
 * node's ears: whether they are displeased shows only against what was said to them. The same branch only, a party's words are nobody's of
 * these two; a silent store gives none.
 * @param {(text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>} sql
 * @param {string} chat @param {string} message @param {{ branch?: string | null, limit?: number }} [opts]
 * @returns {Promise<string[]>}
 */
export async function linesBefore(sql, chat, message, { branch = null, limit = 6 } = {}) {
  try {
    const { messages } = await loadChat(sql, chat, { before: message, limit, branch })
    return messages.flatMap((m) => {
      const words = (m.parts ?? []).filter((p) => p?.type === 'text' && p.text).map((p) => p.text).join(' ').replace(/\s+/g, ' ').trim()
      const who = m.role === 'assistant' ? 'matter' : String(m.metadata?.author ?? '').startsWith('person:') ? 'person' : null
      return words && who ? [`${who}: ${words.slice(0, 220)}`] : []
    })
  } catch { return [] }
}

/** Item 11: the moment (ms) of the person's last words in this matter's talk, or null — a time named after it is not theirs of before.
 *  @param {(text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>} sql @param {string} chat @returns {Promise<number | null>} */
export async function wordsAt(sql, chat) {
  await ensureChatTables(sql)
  const [r] = await sql("SELECT at FROM chat_messages WHERE chat_id = ? AND author LIKE 'person:%' ORDER BY at DESC, id DESC LIMIT 1", [chat])
  return r && Number(r.at) > 0 ? Number(r.at) : null
}

/**
 * 972-7: is the cover of this matter being drawn now — its run works or waits behind another? The core's own answer (the same door, GET);
 * null — it does not say (an older core, no answer): the caller then goes by the age of its own ask.
 * @param {string} chat
 * @param {{ env?: Record<string, string | undefined>, fetchImpl?: typeof fetch }} [io]
 * @returns {Promise<boolean | null>}
 */
export async function coverBusy(chat, { env = process.env, fetchImpl = fetch } = {}) {
  const core = coreUrlOf(env)
  const key = String(env.SETTINGS_SECRET ?? '').trim()
  if (!core || !key) return null
  try {
    const r = await fetchImpl(`${core}/api/agents/matter`, { headers: { 'x-node-key': key }, signal: AbortSignal.timeout(5_000) })
    const b = await r.json().catch(() => null)
    if (!b?.ok || !Array.isArray(b.queue)) return null
    return [b.running, ...b.queue].some((j) => j?.chat === chat && j?.why === 'cover')
  } catch { return null }
}

// core step 993-11-2 (Roma, 2026-12-21, Telegram 3499: «облачка размышлений … вернуть в тот самый чат в Проекты»; the mock 3564–3567):
// what the matter's executor does at this minute — one key of the core's progress dictionary, kept by the run's own hook
export const RUN_ACTS = ['think', 'read', 'search', 'web', 'edit', 'run', 'push', 'browse', 'answer', 'remember', 'remind']
// round 2 (Roma, 2026-12-22, Telegram 3595, 3596: «полную зеркальную копию»): the steps this run's draft drew in Telegram — keys of a closed set
export const RUN_STEPS = ['read', 'file', 'note', 'page', 'hand', 'need', 'window', 'answer', 'work']

/**
 * The live state of ONE matter's executor for its Projects chat — never kept: `{ running: true, act, since, steps }` (act — a key of RUN_ACTS,
 * null before its first call; since — its start, ms; steps — `[{ t, key }]`, the lines its draft drew in Telegram, only when the core gives them),
 * `{ running: false, queued: n }` while n runs stand before it, `{ running: false }`; a cover's run is not the matter's work. null — the core did
 * not answer.
 * @param {string} chat
 * @param {{ env?: Record<string, string | undefined>, fetchImpl?: typeof fetch }} [io]
 * @returns {Promise<{ running: boolean, act?: string | null, since?: number, steps?: { t: number, key: string }[], queued?: number } | null>}
 */
export async function runNow(chat, { env = process.env, fetchImpl = fetch } = {}) {
  const core = coreUrlOf(env)
  const key = String(env.SETTINGS_SECRET ?? '').trim()
  if (!core || !key || !/^[A-Za-z0-9_-]{1,64}$/.test(String(chat ?? ''))) return null
  try {
    const r = await fetchImpl(`${core}/api/agents/matter`, { headers: { 'x-node-key': key }, signal: AbortSignal.timeout(5_000) })
    const b = await r.json().catch(() => null)
    if (!b?.ok || !Array.isArray(b.queue)) return null
    if (b.running?.chat === chat && b.running.why !== 'cover') {
      const steps = (Array.isArray(b.running.steps) ? b.running.steps : []).filter((x) => RUN_STEPS.includes(x?.key) && Number.isFinite(x.t)).slice(-6).map((x) => ({ t: x.t, key: x.key }))
      const since = Date.parse(String(b.running.startedAt ?? ''))
      return { running: true, act: RUN_ACTS.includes(b.running.act) ? b.running.act : null, ...(since > 0 ? { since } : {}), ...(steps.length ? { steps } : {}) }
    }
    const at = b.queue.findIndex((j) => j?.chat === chat && j?.why !== 'cover')
    return at >= 0 ? { running: false, queued: at + (b.running ? 1 : 0) } : { running: false }
  } catch { return null }
}

/**
 * Core step 1006-2: the matters of this element whose agents work at this minute — its executor's and its builder's, a cover aside: for the
 * day, where such a matter runs by itself. The core silent or slow — nobody: the day never waits for it.
 * @returns {Promise<{ chat: string, since: number }[]>} `since` — unix seconds
 */
export async function runningNow({ env = process.env, fetchImpl = fetch, wait = 1_500 } = {}) {
  const core = coreUrlOf(env)
  const key = String(env.SETTINGS_SECRET ?? '').trim()
  if (!core || !key) return []
  const ask = async (lane) => {
    try {
      const b = await (await fetchImpl(`${core}/api/agents/${lane}`, { headers: { 'x-node-key': key }, signal: AbortSignal.timeout(wait) })).json()
      const since = Math.floor(Date.parse(String(b?.running?.startedAt ?? '')) / 1000)
      return b?.ok && b.running?.chat && b.running.why !== 'cover' && since > 0 ? [{ chat: b.running.chat, since }] : []
    } catch { return [] }
  }
  return (await Promise.all([ask('matter'), ask('build')])).flat()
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
 * 968-G1a-1: the model and the effort the person chose last for this matter — a clock's run works by the same choice as their words do
 * (found 2026-12-15: an alarm ran by the element's default whatever the field said). Nothing chosen yet — nulls, the default.
 * 970-2: and WHO chose it (`lastChoice`) — the person's hand or the field's default; a run, a clock, a press never change it.
 * @param {(text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>} sql
 * @param {string} chat
 * @returns {Promise<{ model: string | null, effort: string | null, by: 'person' | 'default' | null }>}
 */
export async function matterModel(sql, chat) {
  await ensureChatTables(sql)
  // 970-3: «"model"» in the text is only a first sieve — a router's hand-over keeps `route: { model }` beside the person's words, and it
  // is never their choice; the newest rows are read and `lastChoice` takes the newest one whose OWN `model` is set
  const rows = await sql("SELECT author, metadata FROM chat_messages WHERE chat_id = ? AND author LIKE 'person:%' AND metadata LIKE '%\"model\"%' ORDER BY at DESC, id DESC LIMIT 50", [chat])
  const talk = rows.reverse().flatMap((r) => {
    let m = null
    try { m = JSON.parse(String(r.metadata ?? 'null')) } catch { /* a broken record chooses nothing */ }
    // the row's metadata holds no author (a column of its own) — the store's own shape, as `UIMessage` gives it
    return m && typeof m === 'object' ? [{ metadata: { ...m, author: r.author } }] : []
  })
  return lastChoice(talk)
}

/**
 * 968-G1a-1 (Roma, 2026-12-15, Telegram 1288: «мне пришлось требовать артефакт это неправильно модель должна и изначально предлагая
 * вариант решение рекомендовать создать Artifact в котором будет концентрироваться технический результат взаимодействия»). Said in every
 * run's task, not only in the executor's law: a conversation keeps the system prompt it was born with, so an older matter hears it only here.
 * @param {string} chat @param {string | null} tg
 */
export const offerArtifact = (chat, tg) =>
  `If what you give is a RESULT they will come back to — a plan, a list, a comparison, a text to send, a drawing — and it is not an artifact yet, offer it in this same answer in one line of your own («сделать из этого артефакт — страницу, которую можно открыть и отправить?»); a small talk or a short fact needs none. ` +
  `They said yes or asked for such a thing — make it now: npm run projects -- artifact ${chat} "<a title a stranger understands>" --description "<what it is and what it gives, ≤160 characters, for that stranger: never «your»>" --body-file <a .md file that starts with the text, not with the title; its sections are ##> --faq-file <a .md file: 2–8 questions its reader will ask, each a ## heading with its answer under it — a text to send or a drawing has none: --faq none> --keywords "<3–8 search words>"${tg ? `, and give it with its own button: --open <artifact id> beside --open ${chat}` : ''}. ` +
  `It is born private; only the person opens it to everybody. A PUBLIC one is never rewritten without their word. `

/**
 * 972 (Roma 1437: «первое сразу же запускают в работу»): the run's task when the person pressed «В работу» in a proposed matter's start
 * window — or its «Позже» minute fell due (the clock entry's words are this task). The agent's own retelling of the proposal is the plan.
 * @param {{ chat: string, retold: string, tg?: string | null }} m
 * @returns {string}
 */
export function stepTask({ chat, retold, tg = null }) {
  return `The person chose in this matter's start window to start it — its start is now (pressed «В работу», or the «Позже» minute came). Your retelling when you proposed it — what you do without them · what you need from them: «${retold}». ` +
    `The matter at this minute: npm run projects -- brief ${chat}. Do now everything that needs no person; keep each thing as it happens (npm run projects -- record ${chat} found|decided "<what>"); what only they can give — ask in ONE answer. ` +
    offerArtifact(chat, tg) +
    `Answer them: ${tg ? `npm run projects -- reply "<what you did and what you need>" --gist "<one paragraph of its gist>" --chat ${tg} --open ${chat}` : `only in this talk, no Telegram — npm run chat -- save --chat ${chat} --via node --author executor --role assistant --text "<your answer>"`}; the next time — npm run projects -- next ${chat} "<the event>" --at … (--place "<where>" and --minutes <n> only when their words name them).`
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
    offerArtifact(chat, tg) +
    `Answer them: ${tg ? `npm run projects -- reply "<your answer>" --gist "<one paragraph of its gist>" --chat ${tg} --open ${chat}` : `only in this talk, no Telegram — npm run chat -- save --chat ${chat} --via node --author executor --role assistant${branch ? ` --branch ${branch}` : ''} --text "<your answer>"`}.`
}
