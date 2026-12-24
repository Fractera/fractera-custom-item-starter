// THE BUILDER BESIDE THE TALK, THIS ELEMENT'S SIDE (node step 983-5; Roma, 2026-12-17, Telegram 2005: «минимум стройка + чат +1 дело должны
// идти параллельно»; 2006: the builder is separate, with a memory of its own, and works in its own copy of the code; the chat does nothing
// heavy itself — it hands the work out). This file standing here IS the sign «this element has a builder»: the core looks for it.
// The core's door `/api/agents/build` takes this element's own key: it makes the copy, runs the builder in it, checks what is finished and
// merges it; here are only the asks. A build is a file of the Projects: its talk, its steps, its card — no second store.
// 🔒 Nobody but the builder changes the code: the agent the person talks to and a matter's executor hand the order out (`startBuild`).
import { sessionOf } from '../chat/store.mjs'
import { coreUrlOf } from '../neighbour.mjs'
import { EFFORTS } from './choice.mjs'

export const BUILD_WHY = ['order', 'words', 'go']
const PASSES = ['main', 'design', 'texts', 'study']

/** Who runs this program — the core says it in every session: the builder of a build, a matter's executor, the agent of the talk. */
export const roleOf = (env = process.env) => (['build', 'matter', 'chat'].includes(String(env.FRACTERA_RUN_ROLE)) ? String(env.FRACTERA_RUN_ROLE) : null)

/**
 * One ask of the core's door: `body` — a POST, none — a GET. → the core's answer, or `{ ok: false, reason }` in words; `noDoor` — this node's
 * core is older than the builder.
 * @param {Record<string, unknown> | null} body
 * @param {{ env?: Record<string, string | undefined>, fetchImpl?: typeof fetch, timeout?: number }} [io]
 * @returns {Promise<Record<string, any> & { ok: boolean, reason?: string, noDoor?: boolean }>}
 */
export async function askBuilder(body, { env = process.env, fetchImpl = fetch, timeout = 20_000 } = {}) {
  const core = coreUrlOf(env)
  const key = String(env.SETTINGS_SECRET ?? '').trim()
  if (!core) return { ok: false, reason: 'the core\'s address is unknown (NODE_DOMAIN_FILE → logs/runtime.json)' }
  if (!key) return { ok: false, reason: 'no node key (SETTINGS_SECRET)' }
  try {
    const r = await fetchImpl(`${core}/api/agents/build`, {
      method: body ? 'POST' : 'GET',
      headers: { 'x-node-key': key, ...(body ? { 'content-type': 'application/json' } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
      signal: AbortSignal.timeout(timeout),
    })
    const b = await r.json().catch(() => null)
    if (r.status === 404 && !b?.reason) return { ok: false, noDoor: true, reason: 'this node\'s core has no builder yet — it needs an update' }
    return b && typeof b.ok === 'boolean' ? b : { ok: false, reason: `the core answered ${r.status}` }
  } catch (e) {
    return { ok: false, lost: true, reason: `the core did not answer: ${e?.message ?? e}` }
  }
}

/**
 * A build starts, or more words for it → `{ ok, started }` · `{ ok, queued: n }` (one build at a time, this one is n-th) ·
 * `{ ok, waits: { why, until } }` (the account's limit, the machine's memory) · `{ ok: false, reason }`.
 * @param {(text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>} sql
 * 992 (✗ until 2026-12-22 only `by` travelled and a build ran on high whatever the person chose): the effort goes too — the person's own, never
 * another's; none sent — the core's default.
 * @param {{ chat: string, title?: string, text: string, why?: string, by?: string | null, effort?: string | null, pass?: string | null, force?: boolean }} job
 * @param {{ env?: Record<string, string | undefined>, fetchImpl?: typeof fetch }} [io]
 */
export async function startBuild(sql, { chat, title = '', text, why = 'order', by = null, effort = null, pass = null, force = false }, io = {}) {
  if (!BUILD_WHY.includes(why)) return { ok: false, reason: `why is one of ${BUILD_WHY.join(', ')}` }
  if (pass && !PASSES.includes(pass)) return { ok: false, reason: `pass is one of ${PASSES.join(', ')}` }
  let session = ''
  try { session = await sessionOf(sql, chat) } catch (e) { return { ok: false, reason: String(e?.message ?? e) } }
  return askBuilder({ chat, session, title, text, why, ...(by ? { by } : {}), ...(by === 'person' && EFFORTS.includes(String(effort)) ? { effort } : {}), ...(pass ? { pass } : {}), ...(force ? { force: true } : {}) }, io)
}

/** What is built now, what waits and until when, the node's check: its stage or its last answer. */
export const buildNow = (io = {}) => askBuilder(null, io)
/** The build that runs (or waits) ends: its talk, its memory and its branch stay. */
export const stopBuild = (chat = null, io = {}) => askBuilder({ action: 'stop', ...(chat ? { chat } : {}) }, { timeout: 60_000, ...io })

/**
 * The builder's last act: the node checks its copy — the whole prebuild, a real build — and puts its commits into the main folder's code, or
 * says what is red. Minutes: asked again and again; a moment when the core is silent is not an end. → the check's answer.
 * @param {{ env?: Record<string, string | undefined>, fetchImpl?: typeof fetch, onStage?: (s: { stage: string, seconds: number, round: number }) => void, pause?: number, silence?: number }} [io]
 */
export async function mergeBuild({ onStage = () => {}, pause = 4000, silence = 120_000, ...io } = {}) {
  const first = await askBuilder({ action: 'merge' }, io)
  if (!first.ok) return first
  let last = '', heard = Date.now()
  for (;;) {
    const b = await askBuilder(null, io)
    if (b.ok) {
      heard = Date.now()
      const c = b.check ?? {}
      if (c.state === 'done') return c
      if (c.state !== 'running') return { ok: false, reason: 'the check is gone — the core was started again: merge once more' }
      const now = `${c.round}:${c.stage}`
      if (now !== last) { last = now; onStage({ stage: c.stage, seconds: c.seconds, round: c.round }) }
    } else if (Date.now() - heard > silence) return b
    await new Promise((r) => setTimeout(r, pause))
  }
}

const WAITS = {
  fiveHour: 'the five hours of the account\'s limit are nearly spent', sevenDay: 'the week of the account\'s limit is nearly spent',
  limit: 'the account\'s limit stopped it', memory: 'the machine is short of memory',
}
const moment = (at) => new Date(at).toLocaleString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
/** Why a build waits and until when. @param {{ why: string, until?: number | null }} w */
export const waitWords = (w) => `${WAITS[w.why] ?? w.why}${w.until ? `, until ${moment(w.until)} — it starts by itself then` : ' — it starts by itself as soon as it can'}`
/** What became of an order, in one line for the agent of the talk: what to tell the person. @param {Record<string, any>} r */
export function startWords(r) {
  if (!r.ok) return `NOT started — ${r.reason}`
  if (r.waits) return `it waits: ${waitWords(r.waits)}. Tell the person until when; their «build it anyway» → npm run builder -- go <matter id> --force`
  if (r.queued) return `its turn is ${r.queued}: one build at a time, the next starts by itself`
  return 'its builder has started'
}

const RED = {
  'dirty-copy': 'files of your copy are not committed',
  conflict: 'new code of the main folder meets yours',
  'prebuild-red': 'the prebuild refused',
  'build-red': 'the real build refused',
  'prebuild-timeout': 'the prebuild did not end in half an hour',
  'build-timeout': 'the real build did not end in half an hour',
  'main-busy': 'the main folder is in the middle of somebody\'s merge',
  'main-unsaved': 'unsaved files of the main folder stand where your build writes',
  'main-keeps-moving': 'the main folder got new code three times during the check',
  'deploy-in-progress': 'a deploy held the folder for half an hour',
  'not-this-build': 'your copy does not stand on this build\'s branch',
  'no-build-runs': 'the node knows no build that runs now',
  'another-merge': 'another build is being checked',
  moved: 'a commit came into the copy during the check',
  stopped: 'the person stopped the build',
}
/** The answer of a check in words: the line, then what it showed. @param {Record<string, any>} c */
export function mergeWords(c) {
  if (c.ok) {
    const commit = String(c.commit ?? '').slice(0, 7)
    return c.already
      ? [`===BUILD_MERGED=== everything of this build is in the main code already (${commit}) — nothing new to check`]
      : [`===BUILD_MERGED=== ${commit} is in the main code: ${c.files?.length ?? 0} file(s), checked in ${c.seconds} s. It is not live: the site changes when the person says «разверни».`]
  }
  const out = [`===BUILD_NOT_MERGED=== ${RED[c.reason] ?? c.reason}${c.detail ? ` — ${c.detail}` : ''}${c.seconds ? ` (${c.seconds} s)` : ''}. The main code is as it was.`]
  for (const f of c.files ?? []) out.push(`  ${f}`)
  for (const l of c.lines ?? []) out.push(`  ${l}`)
  if (c.log) out.push(`the whole log: ${c.log}`)
  return out
}
