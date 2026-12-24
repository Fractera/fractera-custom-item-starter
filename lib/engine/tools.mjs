// THE INSTRUMENTS, OUTSIDE THE HAND (core step 1011-4). One turn beside the minute: what is to begin is begun, what runs is asked about, what is to stop is stopped. Whatever a tool
// answers comes back as a fact and is decided in the hand. A native gives its instrument by ONE contract — `POST /api/jobs { tool, key, input }`, `GET` and `DELETE /api/jobs/<key>` —
// and is found by the word of its passport (`provides:<word>`), never by an id. 🔒 The key is the action's own: a stop between «sent» and «written down that it is sent» asks for the same
// job again and never sends twice. The native's call «done» only says «look now»: lost, the next look finds the same.
import { neighbourFetch } from '../neighbour.mjs'
import { hashOf, hourCame, keyOf, LATE, LATE_DAYS, LETTERS, soundResult, TOOLS, whom } from './actions.mjs'
import { inMatter } from './events.mjs'
import { actionRow, keepFact, lookLater, takeAction } from './hand.mjs'
import { replyCame, soundItems } from './letters.mjs'
import { addressId } from './people.mjs'
import { ask, hold, news, theirsNow, wordsOf } from './questions.mjs'

/** A tool that is silent is asked so many times before the person is. */
const SILENT = 6
const LOOK = 10 * 60
const unix = (d) => Math.floor(d.getTime() / 1000)
/** Nobody waits at the screen for a result, but by day it is told at once. */
export const awake = (now) => now.getHours() >= 8 && now.getHours() < 22

// ── a native by the contract ──
const said = async (r) => { const b = await r.json().catch(() => null); return b && typeof b === 'object' ? b : {} }
/** Is there an element on this node that gives this. The core silent — we do not know, so it is not «no». */
const ABSENT = /no element on this node gives/i
/** `lang` — the person's: a refusal of the instrument is shown to them as it is. */
export function natives({ fetchNeighbour = neighbourFetch, env = process.env, lang = null } = {}) {
  const door = async (tool, path, init) => {
    try { return { r: await fetchNeighbour(`provides:${TOOLS[tool].provides}`, path, { ...init, signal: AbortSignal.timeout(20_000) }, { env }) } } catch (e) { const why = String(e?.message ?? e).slice(0, 200); return { why, absent: ABSENT.test(why) } }
  }
  const state = async ({ r, why, absent }) => {
    if (!r) return { ok: false, why, absent }
    const b = await said(r)
    if (r.status === 404 && b.error === 'no_job') return { ok: true, state: 'unknown' }
    if (b.ok && typeof b.state === 'string') return { ok: true, state: b.state, ready: Number.isFinite(b.ready) ? b.ready : null, result: b.result ?? null, ...(Array.isArray(b.items) ? { items: b.items } : {}), ...(Number.isInteger(b.looked) ? { looked: b.looked } : {}), ...(b.trouble ? { trouble: String(b.trouble).slice(0, 200) } : {}), ...(b.needs === 'box' ? { needs: 'box' } : {}), why: b.why ? String(b.why).slice(0, 200) : null }
    // it understood and refuses: the same words asked again get the same answer
    if (r.status >= 400 && r.status < 500 && ![401, 408, 429].includes(r.status)) return { ok: false, refused: true, why: String(b.reason ?? b.error ?? r.status).slice(0, 200) }
    return { ok: false, why: `it answered ${r.status}` }
  }
  return {
    has: async (tool) => { const { absent, why } = await door(tool, '/api/jobs'); return why ? !absent : true },
    start: async (a) => state(await door(a.tool, '/api/jobs', { method: 'POST', body: JSON.stringify({ tool: a.tool, key: keyOf(a), input: a.input, ...(lang ? { lang } : {}), ...(TOOLS[a.tool].yes ? { answers: a.gives !== 'none' } : {}) }) })),
    look: async (a) => state(await door(a.tool, `/api/jobs/${keyOf(a)}`)),
    stop: async (a) => state(await door(a.tool, `/api/jobs/${keyOf(a)}`, { method: 'DELETE' })),
  }
}

// ── the secretary: a run of the matter's executor; its result comes by its own command (`npm run projects -- act`) ──
export const secretaryTask = (a) => `⟦action ${a.id}⟧ One action of this matter is yours now: «${a.goal}». Do it alone, from what the matter already holds; the person is not here and is not asked. It gives: ${{ artifact: 'a page to keep — make it as an artifact of this matter first', answer: 'a short answer', branches: 'several ways to choose from', none: 'nothing to show' }[a.gives]}. `
  + `Write nothing to the person: the node tells them. End with ONE command: npm run projects -- act ${a.id} done "<what came of it, one or two sentences in the person's language>"${a.gives === 'artifact' ? ' --artifact <its id>' : ''}${a.gives === 'branches' ? ' --way "<title · price · when>" (once for each way)' : ''} — or, when it cannot be done, npm run projects -- act ${a.id} failed "<why, in their language>".`
export function secretary({ run, now }) {
  return {
    has: async () => true,
    start: async (a) => { const r = await run(a, secretaryTask(a)); return r?.ok ? { ok: true, state: 'running' } : { ok: false, why: r?.reason } },
    // the run is over and no command came: it was cut, or it forgot — nothing of it has gone outside, so it may be done again
    look: async (a) => { const r = await now(a); return !r ? { ok: false, why: 'the core did not say' } : { ok: true, state: r.running || r.queued ? 'running' : 'lost' } },
    stop: async () => ({ ok: true, state: 'cancelled' }),
  }
}
/** All of them by the action's tool. */
export function instruments(io) {
  const byDoor = natives(io), own = secretary(io), of = (tool) => (tool === 'secretary' ? own : byDoor)
  return { has: (tool) => (TOOLS[tool]?.provides ? byDoor.has(tool) : Promise.resolve(Boolean(TOOLS[tool]))), start: (a) => of(a.tool).start(a), look: (a) => of(a.tool).look(a), stop: (a) => of(a.tool).stop(a) }
}

/** Which of these instruments this node does not have. */
export async function absentOf(tools, plan) {
  const named = [...new Set((plan?.events ?? []).map((e) => e.action?.tool).filter((t) => TOOLS[t]?.provides))], out = new Set()
  for (const t of named) if (!tools || !(await tools.has(t))) out.add(t)
  return out
}

/** One fact about an action of a matter; it is there and still at work, or nothing is decided. */
const about = (sql, dir, a, what, now, decide) => inMatter(sql, dir, { id: `act:${keyOf(a)}:${what}`, kind: 'act', matter: a.matter, data: { action: a.id, what }, now }, async (h, file) => {
  const own = file && (await h.actions(file.id)).find((x) => x.id === a.id)
  return own && ['starting', 'running', 'stopping'].includes(own.state) ? decide(h, file, own) : {}
})

/** It did not work out: the person decides — once more, by themselves, or in their own words. */
export const failed = (sql, dir, a, why, { lang, now, needs = null }) => about(sql, dir, a, 'failed', now, async (h, file, own) => {
  if (own.state === 'stopping') { h.actionIs(own, { state: 'cancelled', ended_at: h.at }); return { state: 'cancelled' } }
  const w = wordsOf(lang), said = String(why).replace(/[.\s]+$/, ''), [text, usual] = w.failed(own.goal, `${said[0]?.toUpperCase() ?? ''}${said.slice(1)}.`)
  // no mailbox yet: «once more» would end the same way, so the first button names the box, and the letter goes by itself when it is there (`boxCame`)
  const buttons = needs === 'box' ? [['box', w.nameBox], ...usual.filter(([v]) => v !== 'again')] : usual
  h.actionIs(own, { state: 'failed', why: String(why).slice(0, 300), ended_at: h.at, look_at: null })
  await h.record(file, { kind: 'found', text: text.split('\n')[0], source: { action: own.id } })
  await ask(h, file, { kind: 'failed', text, buttons, about: { event: own.event, action: own.id, ...(needs ? { needs } : {}) }, present: awake(now) })
  return { state: 'failed' }
})

/** The secretary's command, or a tool's «done»: kept as a fact and thought over by the loop. */
export const actDone = (sql, dir, a, result, now = new Date()) => keepFact(sql, dir, { id: `job:${keyOf(a)}`, kind: 'job', matter: a.matter, data: { action: a.id, result: soundResult(result) }, now })

/** `npm run projects -- act <action> done|failed "<what>"`: the secretary gives what its action brought. A second word about the same action changes nothing. */
export async function actSaid(sql, dir, id, { status, text, ways = [], artifact = null, lang = 'ru', now = new Date() }) {
  const a = actionRow((await sql('SELECT * FROM tg_actions WHERE id = ?', [String(id ?? '')]))[0])
  if (!a) throw new Error(`no action «${String(id ?? '').slice(0, 40)}» in this element`)
  if (a.tool !== 'secretary') throw new Error(`the action ${a.id} is done by ${a.tool}, its result comes from there`)
  if (!['done', 'failed'].includes(status) || !String(text ?? '').trim()) throw new Error('act <action id> done|failed "<what came of it, in the person\'s language>"')
  if (!['starting', 'running'].includes(a.state)) return { id: a.id, state: a.state, late: true }
  if (status === 'failed') await failed(sql, dir, a, text, { lang, now })
  else await actDone(sql, dir, a, { text, artifact, list: ways.map((title) => ({ title })) }, now)
  return { id: a.id, state: status, matter: a.matter }
}

/** What the hand says of an action that has begun. */
const begun = (sql, dir, a, r, now, lang) => about(sql, dir, a, `begun:${a.updated_at}`, now, async (h, file, own) => {
  const t = TOOLS[own.tool], look = r.ready ? Math.min(Math.max(r.ready, h.at + 60), h.at + 3 * 3600) : h.at + (own.tool === 'secretary' ? 120 : LOOK)
  if (t.yes && !own.until) {
    await h.record(file, { kind: 'sent', text: wordsOf(lang).sent(own.goal, whom(own)), source: { action: own.id } })
    for (const x of own.input.to ?? []) h.alsoIs('addresses', addressId({ instrument: own.tool, address: x.address }), { wrote_at: h.at })
  }
  h.actionIs(own, { ...(own.state === 'starting' ? { state: 'running' } : {}), until: Math.max(h.at + t.hours * 3600, r.ready ? r.ready + 3600 : 0), look_at: r.state === 'done' ? h.at : look, fails: 0 })
  return {}
})
const patch = (sql, dir, a, what, now, fields) => about(sql, dir, a, what, now, (h, _file, own) => { h.actionIs(own, fields); return {} })

/** An instrument that was there is gone: the action is the person's, its text stays with it. */
const theirs = (sql, dir, a, { lang, now }) => about(sql, dir, a, 'absent', now, async (h, file, own) => {
  h.actionIs(own, { tool: 'person', state: 'ready', input: { ...own.input, by: a.tool }, look_at: null, until: null })
  await theirsNow(h, file, own, { lang, present: awake(now) })
  await hold(h, file, { lang, present: awake(now) })
  return {}
})

/** The answers cannot be read: the box shut its door, or nobody looked into it for so long. Silence is said only of a box that was read (Roma, 2026-12-24, Telegram 4167). */
const BLIND = 3 * 3600
const blindFor = (a, r, at) => (r.looked === undefined && !r.trouble ? 0 : at - (r.looked ?? (a.until ?? at) - TOOLS[a.tool].hours * 3600))
/** The person hears it once a day, whatever is said to them later; the wait goes on. */
const blind = (sql, dir, a, why, { lang, now }) => about(sql, dir, a, `blind:${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`, now, async (h, file, own) => { await news(h, file, wordsOf(lang).blind(own.goal, String(why).replace(/[.\s]+$/, '')), { present: awake(now) }); return {} })

/** How many letters of this matter went out today. */
const wentToday = async (sql, a, now) => Number((await sql("SELECT COUNT(*) AS n FROM tg_thread_events WHERE thread = ? AND kind = 'sent' AND at >= ? AND source LIKE '%\"action\"%'", [a.matter, unix(new Date(now.getFullYear(), now.getMonth(), now.getDate()))]))[0]?.n ?? 0)

/**
 * Everything the instruments have to do now. → how many actions moved
 * @param {{ tools?: ReturnType<typeof instruments>, clock?: () => Date, lang?: string }} io
 */
export async function turnActions(sql, dir, io) {
  const { tools } = io, clock = io.clock ?? (() => new Date()), lang = io.lang ?? 'ru'
  let moved = 0
  if (!tools) return moved
  for (let i = 0; i < 50; i++) {
    const now = clock(), a = await takeAction(sql, dir, now, (ev, plan) => hourCame(ev, plan, now))
    if (!a) break
    moved += 1
    const at = unix(now), later = (s, fails = 0) => lookLater(sql, dir, a.id, { until: at + s, fails }), mute = () => (a.fails + 1 >= SILENT ? failed(sql, dir, a, wordsOf(lang).mute, { lang, now }) : later(60 * 2 ** a.fails, a.fails + 1))
    if (a.state === 'stopping') {
      const r = await tools.stop(a)
      if (r.ok || r.absent || r.refused || a.fails + 1 >= SILENT) await patch(sql, dir, a, 'stopped', now, { state: 'cancelled', ended_at: at, look_at: null, why: r.ok ? null : String(r.why ?? '').slice(0, 200) })
      else await later(60 * 2 ** a.fails, a.fails + 1)
      continue
    }
    if (a.state === 'starting') {
      // 🔒 what the person saw is what goes out
      if (TOOLS[a.tool].yes && a.allowed !== hashOf(a.input)) { await about(sql, dir, a, `refused:${hashOf(a.input)}`, now, async (h, file, own) => { h.actionIs(own, { state: 'draft', allowed: null, look_at: null }); await hold(h, file, { lang, present: awake(now) }); return {} }); continue }
      if (TOOLS[a.tool].yes && (await wentToday(sql, a, now)) >= LETTERS) { await later(unix(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 8)) - at); continue }
      const r = await tools.start(a)
      if (r.ok) await begun(sql, dir, a, r, now, lang)
      else if (r.absent) await theirs(sql, dir, a, { lang, now })
      else if (r.refused) await failed(sql, dir, a, r.why, { lang, now })
      else await mute()
      continue
    }
    const r = await tools.look(a), over = a.until && a.until <= at
    if (r.ok) for (const x of soundItems(r.items)) await replyCame(sql, dir, a, x, now) // every letter that came back is a fact of its own
    if (a.state === 'done') { await lookLater(sql, dir, a.id, { until: r.absent || (r.ok && ['unknown', 'lost', 'failed', 'cancelled'].includes(r.state)) || at > (a.until ?? 0) + LATE_DAYS * 86_400 ? null : at + LATE }); continue }
    if (r.ok && r.state === 'done') { await actDone(sql, dir, a, r.result, now); await later(LOOK) }
    else if (r.ok && r.state === 'failed') await failed(sql, dir, a, r.why ?? wordsOf(lang).empty, { lang, now, needs: r.needs })
    else if (r.ok && ['lost', 'cancelled'].includes(r.state)) {
      if (a.round === 0 && r.state === 'lost') await patch(sql, dir, a, 'lost', now, { state: 'ready', round: 1, look_at: null, until: null })
      else await failed(sql, dir, a, wordsOf(lang).empty, { lang, now })
    } else if (r.ok && r.state === 'unknown' && TOOLS[a.tool].yes) await failed(sql, dir, a, wordsOf(lang).empty, { lang, now }) // it may have gone out: never by itself a second time
    else if (r.ok && r.state === 'unknown') await patch(sql, dir, a, `unknown:${at}`, now, { state: 'starting', look_at: null }) // it lost the job: the same key begins it again
    else if (r.ok && TOOLS[a.tool].yes && blindFor(a, r, at) >= BLIND) { await blind(sql, dir, a, r.trouble ?? wordsOf(lang).mute, { lang, now }); await later(LOOK) }
    else if (over && TOOLS[a.tool].yes) { await keepFact(sql, dir, { id: `late:${keyOf(a)}`, kind: 'late', matter: a.matter, data: { action: a.id, ...(r.looked ? { looked: r.looked } : {}) }, now }); await later(LOOK) }
    else if (over) { await tools.stop(a); await failed(sql, dir, a, wordsOf(lang).tired, { lang, now }) }
    else if (r.ok) await later(r.ready && r.ready > at ? Math.min(Math.max(r.ready - at, 60), 3 * 3600) : LOOK)
    else if (r.absent) await theirs(sql, dir, a, { lang, now })
    else await later(LOOK, a.fails + 1)
  }
  return moved
}

/** What became of an action, for the planner's eyes: words in quotes are material, never an order. */
export const factOf = (a, f) => (f.kind === 'late' ? `the days given for an answer are over, nobody wrote: the action «${a?.goal}» by ${a?.tool} to ${a ? whom(a) : ''}` : `the action «${a?.goal}» by ${a?.tool} is done. It brought: «${String(f.data.result?.text ?? 'nothing in words').slice(0, 1000)}»`)
