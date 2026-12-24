// THE ROUTER'S HAND-OVER (node step 970-3; Roma, 2026-12-15, Telegram 1303: «в основной ленте пользователь говорит … маршрутизатор …
// говорит: Рома я получил твоё сообщение … речь идёт о двух делах»; 2026-12-16, 1621/1632: the router also picks the model and the effort).
// The face's own turn IS the router — no second model call per phrase: the face reads the phrase, names each part's matter and the KIND
// of work it asks for, and hands the part here. The part is kept in the matter's talk as the person's words (the one door), and the
// matter's OWN executor starts on the model the policy gives (`routing.json`): the person's own choice in that matter always wins, a
// build is Opus (high, or the person's own effort) always. The executor answers with the matter's card; the face never does the matter's work.
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { saveMessage } from '../chat/store.mjs'
import { ensureChatTables } from '../chat/tables.mjs'
import { said } from '../engine/loop.mjs'
import { MODELS, EFFORTS } from './choice.mjs'
import { roleOf, startBuild } from './builder.mjs'
import { matterModel, offerArtifact, runMatter } from './dispatch.mjs'

export const KINDS = ['talk', 'hint', 'text', 'plan', 'research', 'build']
const HERE = dirname(fileURLToPath(import.meta.url))
/** The folder this program runs from: the talk's and the matters' — the main one; the builder never hands a build out. */
const MAIN = join(HERE, '..', '..')

/** The element's policy, `lib/matters/routing.json`; a broken or missing file — the starting table of Roma's three loves. */
export function routingTable(file = join(HERE, 'routing.json')) {
  const start = { talk: ['haiku', 'medium'], hint: ['haiku', 'medium'], text: ['sonnet', 'medium'], plan: ['sonnet', 'medium'], research: ['sonnet', 'medium'], build: ['opus', 'high'] }
  let kinds = {}
  try { kinds = JSON.parse(readFileSync(file, 'utf8'))?.kinds ?? {} } catch { /* the starting table answers */ }
  return Object.fromEntries(KINDS.map((k) => {
    const row = kinds[k]
    const ok = row && MODELS.includes(row.model) && EFFORTS.includes(row.effort)
    return [k, ok ? { model: row.model, effort: row.effort } : { model: start[k][0], effort: start[k][1] }]
  }))
}

/** 989-14: the model of the secretary's morning review — the policy's `review` row (Roma 3017: «давай оставим хайку»), Haiku medium
 *  when the row is missing or broken. Not a kind of the router: nobody hands a phrase to it. */
export function reviewRoute(file = join(HERE, 'routing.json')) {
  let row = null
  try { row = JSON.parse(readFileSync(file, 'utf8'))?.review ?? null } catch { /* the default answers */ }
  return row && MODELS.includes(row.model) && EFFORTS.includes(row.effort) ? { model: row.model, effort: row.effort } : { model: 'haiku', effort: 'medium' }
}

/**
 * Which model a matter's run starts on → `{ model, effort, by, kind }`.
 * 🔒 A build is Opus, always — never routed down to another model (Roma 1628); its effort is high unless the person chose their own (992).
 * 🔒 Otherwise the person's own choice in this matter wins (970-2, `by: person`); only then the policy's row for the kind.
 * The node's rule (840-4): Sonnet and Haiku run on medium.
 * @param {{ kind: string, chosen?: { model: string | null, effort: string | null, by: string | null } | null, table?: Record<string, { model: string, effort: string }> }} q
 */
export function routeOf({ kind, chosen = null, table = routingTable() }) {
  const k = KINDS.includes(kind) ? kind : 'talk'
  const effortOf = (model, effort) => (model === 'opus' ? (EFFORTS.includes(effort) ? effort : 'high') : 'medium')
  // core step 992 (Roma, 2026-12-20, card 5dd95b87): a build is Opus on high; the person's own Opus effort in the matter wins, max included
  if (k === 'build') return chosen?.by === 'person' && chosen.model === 'opus' && EFFORTS.includes(chosen.effort)
    ? { model: 'opus', effort: chosen.effort, by: 'person', kind: k } : { model: 'opus', effort: 'high', by: 'router', kind: k }
  if (chosen?.by === 'person' && MODELS.includes(chosen.model)) return { model: chosen.model, effort: effortOf(chosen.model, chosen.effort), by: 'person', kind: k }
  const row = table[k]
  return { model: row.model, effort: effortOf(row.model, row.effort), by: 'router', kind: k }
}

/**
 * 992: the effort of a build as the person chose it in this matter → `{ by: 'person', effort }`; nobody chose → `{}`, the core's own default.
 * @param {(text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>} sql @param {string} chat
 * @returns {Promise<{ by?: 'person', effort?: string }>}
 */
export async function chosenEffort(sql, chat) {
  const r = routeOf({ kind: 'build', chosen: await matterModel(sql, chat) })
  return r.by === 'person' ? { by: 'person', effort: r.effort } : {}
}

/**
 * The executor's task for a part handed from the main feed: the part, the whole phrase it came from, where to answer.
 * @param {{ chat: string, message: string, part: string, whole?: string | null, tg?: string | null }} h
 */
export function handTask({ chat, message, part, whole = null, tg = null, told = null }) {
  const from = whole && whole.trim() !== part.trim() ? ` It is a part of their phrase «${whole.trim()}» — the rest went to other matters or was answered in the feed; answer only this matter's part.` : ''
  // core step 993-10 item 7: what code already did with their words (the next time set) — said in the answer, never done again
  const did = told ? ` ${String(told).trim()}` : ''
  return `The person wrote in the element's main Telegram feed, and the face handed this matter its words (message ${message} of this talk): «${part}».${from}${did} ` +
    offerArtifact(chat, tg) +
    `Answer them: ${tg ? `npm run projects -- reply "<your answer>" --gist "<one paragraph of its gist>" --chat ${tg} --open ${chat}` : `only in this talk, no Telegram — npm run chat -- save --chat ${chat} --via node --author executor --role assistant --text "<your answer>"`}.`
}

/**
 * 983-5: the builder's task — the person's words and the one command its answer goes by. The builder stands in its own copy of the code: the
 * talk and the files are the main folder's, so their commands name that folder.
 * @param {{ chat: string, message: string, part: string, whole?: string | null, tg?: string | null, main?: string }} h
 */
export function buildTask({ chat, message, part, whole = null, tg = null, main = MAIN }) {
  const from = whole && whole.trim() !== part.trim() ? ` It is a part of their phrase «${whole.trim()}» — the rest is somebody else's; build only this part.` : ''
  const run = `npm --prefix ${/^[\w@%+=:,./\\-]+$/.test(main) ? main : JSON.stringify(main)} run`
  return `The person's words (message ${message} of this matter's talk): «${part}».${from} ` +
    `When it is merged — or it turned out that it cannot be — answer them once: ${tg ? `${run} projects -- reply "<your answer>" --gist "<one paragraph of its gist>" --chat ${tg} --open ${chat}` : `only in this talk, no Telegram — ${run} chat -- save --chat ${chat} --via node --author executor --role assistant --text "<your answer>"`}.`
}

/**
 * Hand a part of the person's phrase to its matter → `{ ok, route, message, run }` (the run: started · queued · a reason in words).
 * 983-5: a build goes to the element's builder, never to the matter's executor, which may not touch the code (`run.builder`); a node whose core
 * has no builder yet — the executor, as before.
 * @param {(text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>} sql
 * @param {{ file: string, title?: string, part: string, kind: string, whole?: string | null, tg?: string | null, msg?: number | null, at?: number, pass?: string | null, force?: boolean, told?: string | null, engine?: string | null, lang?: string }} h
 *   engine — core step 1011-6: the element's folder when these words are the planner's (`forEngine`, lib/engine/answer.mjs): they are kept for the loop, and only when there is nothing in them for it the
 *   executor answers — `run.engine`, the id of the kept words
 * @param {{ env?: Record<string, string | undefined>, fetchImpl?: typeof fetch, table?: Record<string, { model: string, effort: string }> }} [io]
 */
export async function handWords(sql, { file, title = '', part, kind, whole = null, tg = null, msg = null, at = Date.now(), pass = null, force = false, told = null, engine = null, lang = 'ru' }, { env = process.env, fetchImpl = fetch, table = routingTable() } = {}) {
  const text = String(part ?? '').trim()
  if (!text) return { ok: false, reason: 'the part is empty' }
  if (!KINDS.includes(kind)) return { ok: false, reason: `--kind is one of ${KINDS.join(', ')}` }
  await ensureChatTables(sql)
  const route = routeOf({ kind, chosen: await matterModel(sql, file), table })
  // the person's words in the matter's talk; the route beside them as `{ kind, pick, effort, by }` — the word «model» never appears in
  // it, so no reader of the person's choice (`matterModel`, the field) can take a router's pick for theirs.
  // No Telegram key (tg_chat, tg_msg): one Telegram message may feed two matters, and the feed keeps it once.
  const author = tg && /^\d{1,20}$/.test(String(tg)) ? `person:telegram-${tg}` : 'person:telegram'
  const note = { kind: route.kind, pick: route.model, effort: route.effort, by: route.by }
  const saved = await saveMessage(sql, file, { role: 'user', parts: [{ type: 'text', text }], metadata: { via: 'telegram', author, at, route: note, ...(Number.isSafeInteger(msg) ? { feedMsg: msg } : {}) } })
  if (kind === 'build') {
    const before = await sql("SELECT id FROM chat_messages WHERE chat_id = ? AND id <> ? AND metadata LIKE '%\"kind\":\"build\"%' LIMIT 1", [file, saved.id])
    const r = await startBuild(sql, { chat: file, title, text: buildTask({ chat: file, message: String(saved.id), part: text, whole, tg }), why: before.length ? 'words' : 'order', by: route.by, effort: route.effort, pass, force }, { env, fetchImpl })
    if (!r.noDoor && r.reason !== 'no-builder') return { ok: true, route, message: saved.id, run: { ...r, builder: true } }
    // a matter's executor may not change code: its words would come back to itself, run after run
    if (roleOf(env) === 'matter') return { ok: true, route, message: saved.id, run: { ok: false, builder: true, reason: 'this element has no builder yet: a change of code is the element agent\'s build — say so in your answer' } }
  }
  const task = handTask({ chat: file, message: String(saved.id), part: text, whole, tg, told })
  if (engine) {
    const r = await said(sql, engine, { id: String(saved.id), matter: file, text, words: whole && whole.trim().length <= 120 ? whole.trim() : null, lang, live: true, now: new Date(at), talk: { text: task, model: route.model, effort: route.effort, by: route.by, kind: route.kind } })
    if (r.erase) return { ok: true, route, message: saved.id, run: { ok: true, engine: r.id, erase: r.erase, text: r.text } }
    return { ok: true, route, message: saved.id, run: { ok: true, engine: r.id, ...(r.stopped ? { stopped: true, gone: r.gone ?? [] } : {}) } }
  }
  const run = await runMatter(sql, { chat: file, title, text: task, why: 'words', model: route.model, effort: route.effort, by: route.by, kind: route.kind }, { env, fetchImpl })
  return { ok: true, route, message: saved.id, run }
}
