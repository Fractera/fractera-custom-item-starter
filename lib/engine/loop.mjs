// THE LOOP THAT NEVER STANDS (core step 1011-3; Roma, 2026-12-24, Telegram 4151: «стабильную автономную проактивную архитектуру которая пользователь сказал сделать и она действует …
// до решения в паре с пользователем»). Whatever happens in a matter the engine leads is a fact; one whose words must be understood is thought over outside the hand and decided inside it;
// after every one something holds the matter (`hold`) — an event ahead, a question, a thought — or code asks the person what comes next. A model names what and when, code writes.
// The loop runs beside the element's minute (`thread-bound.ts`) and right after the person's own words; two of them never think one fact (its lease).
import { catalogOf, entryOf, passed, readSchedule } from '../cron/pen.mjs'
import { planStep, switchOff } from '../projects/clock.mjs'
import { offPlaces, stateIs } from '../projects/next.mjs'
import { getThread, nodeOf } from '../projects/threads.mjs'
import { actIn, goneOut, LIVE_ACTION, permitIn, wayLine } from './actions.mjs'
import { endEvent, eventById, inMatter, lead, leadOf, LIVE, ofEntry } from './events.mjs'
import { actionRow, happened, holdFact, keepFact, keepThought, questionRow, settleFact, takeFact, tell } from './hand.mjs'
import { knownAddresses, addressOf, meet } from './people.mjs'
import { leadIn, plannedIn, stepIs } from './moves.mjs'
import { ask, endQuestion, hold, news, theirsNow, wordsOf } from './questions.mjs'
import { plannerInput, soundPlan } from './think.mjs'
import { absentOf, awake, factOf, turnActions } from './tools.mjs'

/** Thoughts over one matter in a day; more — the person is asked first. */
export const CAP = 20
/** A model that fell silent or answered in no form is asked so many times, then the person is. */
const TRIES = 3
const CLOSED = new Set(['done', 'cancelled'])
const STOP = /^[\s.!«"]*(?:стоп|остановись|останови(?:\s+(?:это|дело|вс[её]))?|хватит|отбой|stop|cancel(?:\s+it)?)[\s.!»"]*$/iu
const unix = (d) => Math.floor(d.getTime() / 1000)
const dayStart = (now) => new Date(now.getFullYear(), now.getMonth(), now.getDate())
const same = (a, b) => String(a).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim() === String(b).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

/**
 * The person's words in a matter: kept at once, thought over by `work`. «Стоп» needs no thought. `id` — the message's own, so that one that came twice is one.
 * @returns {Promise<{ id: string, again?: true, stopped?: boolean }>}
 */
export async function said(sql, dir, { id, matter, text, now = new Date(), lang = 'ru' }) {
  if (STOP.test(text)) return { id, stopped: true, ...(await stopMatter(sql, dir, matter, { id: `said:${id}`, text, now, lang })) }
  return keepFact(sql, dir, { id: `said:${id}`, kind: 'said', matter, data: { text: String(text).slice(0, 4000) }, now })
}

/** «Стоп»: nothing of this matter happens any more — its hours, its questions, the thoughts on their way, what is being done; what has gone out already is named. → { events, title, gone } */
export const stopMatter = (sql, dir, matter, { id, text = '', now = new Date(), lang = 'ru' } = {}) => inMatter(sql, dir, { id, kind: 'stop', matter, data: { text }, now }, async (h, file) => {
  if (!file) throw new Error('no such matter')
  const events = (await h.events(file.id)).filter((e) => LIVE.has(e.state)).length, gone = goneOut(await h.actions(file.id))
  for (const f of await sql("SELECT id FROM tg_facts WHERE matter = ? AND state = 'new' AND deeds IS NULL", [file.id])) h.alsoIs('facts', f.id, { state: 'done', why: 'stopped by the person' })
  if (!CLOSED.has(file.state)) {
    switchOff(h.plan, { thread: file.id, now })
    await stateIs(h, file, 'cancelled', text || wordsOf(lang).stop)
    await offPlaces(h, file, { why: 'cancelled' })
  }
  return { events, title: file.title, gone }
})

const atOf = (e) => ({ start: e.day, time: e.at })
const ahead = (e, now) => e.day && e.at && !passed({ repeat: 'once', ...atOf(e) }, now)
/** What an event is, beside its hour. */
const fieldsOf = (e) => ({ day: e.day, not_before: e.not_before, not_after: e.not_after, asks: e.minutes && !(e.action && e.action.tool !== 'person') ? 1 : 0, ...(e.minutes ? { minutes: e.minutes } : {}), ...(e.what ? { what: e.what } : {}), ...(e.place ? { place: { name: e.place } } : {}) })

/** One event the planner named: the same one gets what is new of it, a new one is born; its hour, when it has one ahead, goes on the calendar. */
async function writeEvent(h, file, e, had) {
  const hour = ahead(e, h.now) ? { at: atOf(e), minutes: e.minutes ?? had?.minutes, what: e.what ?? had?.what, place: e.place ? { name: e.place } : had?.place } : null
  let ev = had
  const own = entryOf(h.plan, ev?.entry)
  if (ev && hour && own && !passed(own, h.now)) { // it moves
    Object.assign(own, atOf(e), { saidAt: h.now.toISOString(), ...(hour.minutes ? { minutes: hour.minutes } : {}), ...(hour.place ? { place: hour.place } : {}) })
    delete own.timeless
    h.eventIs(ev, { ...ofEntry(own), state: 'open' })
  } else if (ev && !ev.lead && hour) { // a planned one gets its first hour, or another after the one that is over
    const { entry } = planStep(h.plan, file, { ...hour, text: ev.title }, { events: catalogOf(h.dir), now: h.now })
    entry.step = ev.id
    await h.mark(file, ev.id, { entry: entry.id, status: 'planned' })
    h.eventIs(ev, { ...ofEntry(entry), state: 'open' })
  } else if ((ev ? ev.lead : !leadOf(await h.events(file.id)))) {
    if (hour) await leadIn(h, file, { step: ev?.title ?? e.title, ...hour })
    else if (!ev) await lead(h, file, { step: e.title })
    ev = leadOf(await h.events(file.id))
  }
  // beside the one that leads; or the words of an event done before: it is another one now, `lead` makes none of them
  if (!ev) ev = eventById(await h.events(file.id), (await plannedIn(h, file, { kind: 'decided', text: e.title }, { hour })).id)
  const more = fieldsOf(e)
  h.eventIs(ev, had ? Object.fromEntries(Object.entries(more).filter(([, v]) => v)) : more)
  return ev
}

/** What follows from the person's words and the planner's form. Inside the hand. */
async function afterSaid(h, file, f, plan, { lang, about }) {
  await h.record(file, { kind: 'said', text: f.data.text, source: { fact: f.id } })
  const open = (await h.questions(file.id))[0] ?? null, asked = open?.about?.event ?? null
  if (!plan) { const w = wordsOf(lang); await ask(h, file, { kind: 'lost', present: about.present, text: w.lost(f.data.text.slice(0, 120))[0], buttons: w.lost('')[1] }); return { road: 'lost' } }
  // words that are nothing to do leave the matter, its question too, as it was
  if (!plan.events.length && !plan.ask && !plan.finish) return { road: 'plan', events: 0, held: await hold(h, file, { lang, present: about.present, except: f.id }) }
  if (open) endQuestion(h, file, open, 'answered', f.data.text)
  return follow(h, file, f, plan, { lang, about, asked })
}

/** The planner's form becomes events, their actions and a question. `asked` — the event the answered question was about. */
async function follow(h, file, f, plan, { lang, about, asked = null }) {
  const live = (await h.events(file.id)).filter((e) => LIVE.has(e.state)), out = [], missing = new Set()
  let nobody = null
  if (plan.finish) {
    for (const e of live) await over(h, file, e, 'done')
  }
  for (const e of plan.events) {
    const had = live.find((x) => same(x.title, e.title)) ?? (plan.events.length === 1 ? eventById(live, asked) ?? (live.length === 1 && about.moves(e, live[0]) ? live[0] : null) : null)
    const ev = await writeEvent(h, file, e, had)
    out.push(ev)
    if (e.action?.letter && !e.action.letter.to.length) nobody ??= ev
    else if (e.action) for (const a of await actIn(h, file, ev, e.action, { absent: about.absent })) { missing.add(a.input.by); await theirsNow(h, file, a, { lang, present: about.present }) }
  }
  if (plan.ask) {
    const waits = out.find((e) => !entryOf(h.plan, e.entry)) ?? null
    await ask(h, file, { kind: plan.ask.about, present: about.present, text: plan.ask.text, buttons: [...plan.ask.options.map((o) => ['say', o]), ['words', wordsOf(lang).words]], about: waits ? { event: waits.id } : null })
  } else if (nobody) { const [text, buttons] = wordsOf(lang).whom(); await ask(h, file, { kind: 'whom', present: about.present, text, buttons, about: { event: nobody.id } }) }
  return { road: 'plan', events: out.length, missing: [...missing], held: await hold(h, file, { lang, present: about.present, except: f.id }) }
}

/** What a tool brought, or nobody answered in the days given. The action and its event are over, the person hears it, and what comes next is thought over — or, when it brought several ways, is theirs to choose. */
async function afterAct(h, file, f, plan, { lang, about }) {
  const a = (await h.actions(file.id)).find((x) => x.id === f.data.action), w = wordsOf(lang), late = f.kind === 'late'
  if (!a || !LIVE_ACTION.has(a.state) || a.state === 'stopping') return { road: 'none' }
  const r = f.data.result ?? {}, ev = eventById(await h.events(file.id), a.event), list = a.gives === 'branches' ? r.list ?? [] : []
  h.actionIs(a, { state: 'done', result: r, why: late ? 'nobody answered' : null, ended_at: h.at, look_at: null })
  await h.record(file, { kind: 'found', text: late ? w.silent(a.goal) : [`${a.goal}: ${r.text ?? ''}`.replace(/: $/, ''), ...list.map((x) => `• ${wayLine(x)}`)].join('\n').slice(0, 4000), source: { action: a.id, ...(r.artifact ? { artifact: r.artifact } : {}) } })
  if (ev && LIVE.has(ev.state)) await over(h, file, ev, 'done')
  for (const x of list) { const to = addressOf(x.party); if (to) await meet(h, to, { source: 'page', name: x.title }) }
  if (list.length) { await ask(h, file, { kind: 'which', present: about.present, text: w.which(a.goal), buttons: [...list.slice(0, 8).map((x) => ['say', wayLine(x)]), ['words', w.words]], about: { action: a.id } }); return { road: 'ways', held: 'question' } }
  await news(h, file, late ? `${w.silent(a.goal)}.` : w.ready(a.goal, r.text), { present: about.present })
  return follow(h, file, f, plan ?? { events: [], ask: null, finish: false }, { lang, about })
}

/** An event is over: what it leads or plans follows it. */
async function over(h, file, ev, state) {
  if (ev.lead) { const s = entryOf(h.plan, ev.entry); if (s && !passed(s, h.now)) s.enabled = false; await lead(h, file, { step: null, end: state }) }
  else if (state === 'done') await stepIs(h, file, ev.id, 'done')
  else endEvent(h, ev, state)
}

/** The person pressed under a question. The second press finds it answered. `value` — a button's own; `words` and `say` come as `said`. → { ok, held? } */
export const pressed = (sql, dir, { question, value, now = new Date(), lang = 'ru' }) => sql('SELECT matter FROM tg_questions WHERE id = ?', [question]).then(([row]) => {
  if (!row) return { ok: false, why: 'gone' }
  return inMatter(sql, dir, { id: `press:${question}`, kind: 'press', matter: row.matter, data: { question, value }, now }, (h, file) => pressIn(h, file, { question, value, lang }))
})
/** The same inside a fact. */
export async function pressIn(h, file, { question, value, lang }) {
  const q = file && (await h.questions(file.id)).find((x) => x.id === question), w = wordsOf(lang)
  if (!q) return { ok: false, why: 'answered' }
  const ev = eventById(await h.events(file.id), q.about?.event)
  endQuestion(h, file, q, 'answered', value)
  if (q.kind === 'done' && ev) {
    await h.record(file, { kind: 'decided', text: (value === 'yes' ? w.did : w.not)(ev.title) })
    if (value === 'yes') await over(h, file, ev, 'done')
    else h.eventIs(ev, { state: 'open', entry: null })
  }
  if (q.kind === 'permit') {
    for (const { id } of q.about?.actions ?? []) { const a = (await h.actions(file.id)).find((x) => x.id === id && x.state === 'draft'); if (a) await h.record(file, { kind: 'decided', text: value === 'yes' ? w.send(a.goal) : w.unsent(a.goal) }) }
    for (const id of await permitIn(h, file, q.about, value === 'yes')) { const e = eventById(await h.events(file.id), id); if (e && LIVE.has(e.state)) await over(h, file, e, 'cancelled') }
  }
  if (q.kind === 'failed') {
    const a = (await h.actions(file.id)).find((x) => x.id === q.about?.action)
    if (a?.state === 'failed' && ev && LIVE.has(ev.state)) h.actionIs(a, { ...(value === 'again' ? { round: a.round + 1 } : { tool: 'person', input: { ...a.input, by: a.tool } }), state: 'ready', fails: 0, look_at: null, until: null, ended_at: null })
  }
  if (q.kind === 'close' && value === 'yes') { switchOff(h.plan, { thread: file.id, now: h.now }); await stateIs(h, file, 'done', w.closed); await offPlaces(h, file, { why: 'done' }) }
  if (q.kind === 'cap' && value === 'yes') for (const f of await h.sql("SELECT id FROM tg_facts WHERE matter = ? AND state = 'new' AND deeds IS NULL", [file.id])) h.alsoIs('facts', f.id, { held: null })
  // «Позже», «Подбери сам», «Ещё нет»: the matter's own check holds it, nobody is asked twice in a row
  if (['later', 'any'].includes(value) || (q.kind === 'close' && value === 'no') || q.kind === 'cap') return { ok: true, held: 'check' }
  return { ok: true, held: await hold(h, file, { lang, present: true }) }
}

/** How many thoughts this matter may still have today. */
async function left(sql, matter, now) {
  const from = unix(dayStart(now)), n = async (q) => Number((await sql(q, [matter, from]))[0]?.n ?? 0)
  const spent = await n('SELECT COUNT(*) AS n FROM tg_facts WHERE matter = ? AND at >= ? AND thought IS NOT NULL')
  return { spent, left: CAP * (1 + await n("SELECT COUNT(*) AS n FROM tg_questions WHERE matter = ? AND done_at >= ? AND kind = 'cap' AND answer = 'yes'")) - spent }
}

/** The questions whose minute came and nobody saw yet, together. Said first, marked after: a stop between shows one twice, never none. → how many */
async function show(sql, dir, io, now) {
  const due = (await sql("SELECT * FROM tg_questions WHERE state IN ('open', 'news') AND shown = 0 AND show_at <= ? ORDER BY show_at, rowid LIMIT 8", [unix(now)])).map(questionRow)
  const list = []
  for (const q of due) list.push({ q, file: await getThread(sql, q.matter) })
  const there = list.filter((x) => x.file)
  if (!there.length || !(await io.say(there))?.ok) return 0
  await tell(sql, dir, { kind: 'shown', now }, (h) => { for (const { q } of there) h.alsoIs('questions', q.id, { shown: unix(now), ...(q.state === 'news' ? { state: 'said', done_at: unix(now) } : {}) }) })
  return there.length
}

/**
 * The loop's one turn: everything that may be thought over now, then every question whose minute came.
 * @param {{ think: (pack: string, input: string) => Promise<any>, run: (matter: any, text: string) => Promise<{ ok: boolean }>, say: (list: any[]) => Promise<{ ok: boolean }>, lang?: string, clock?: () => Date, about?: string,
 *   tools?: ReturnType<typeof import('./tools.mjs').instruments>, need?: (tool: string, goal: string) => Promise<unknown> }} io
 *   run — today's road, a run of the matter's executor, where the core has no such door
 * @returns {Promise<{ thought: number, waits: number, acts: number, shown: number }>}
 */
export async function work(sql, dir, io) {
  const out = { thought: 0, waits: 0, acts: 0, shown: 0 }
  for (let i = 0; i < 10; i++) { // what a tool brought is thought over in the same turn, what was thought up begins in it
    await think(sql, dir, io, out)
    const moved = await turnActions(sql, dir, io)
    out.acts += moved
    if (!moved) break
  }
  out.shown = await show(sql, dir, io, (io.clock ?? (() => new Date()))())
  return out
}

const THOUGHT = new Set(['said', 'job', 'late'])
async function think(sql, dir, io, out) {
  const clock = io.clock ?? (() => new Date()), lang = io.lang ?? 'ru'
  for (let i = 0; i < 50; i++) {
    const now = clock(), f = await takeFact(sql, dir, now)
    if (!f) break
    const file = nodeOf((await sql('SELECT * FROM tg_nodes WHERE id = ?', [f.matter]))[0])
    if (!THOUGHT.has(f.kind) || !file || CLOSED.has(file.state)) { await settleFact(sql, dir, f, () => ({ road: 'none' }), now); continue }
    const own = f.kind === 'said', present = own ? now - f.at * 1000 < 15 * 60_000 : awake(now), wait = (s, why, tries = f.tries) => { out.waits += 1; return holdFact(sql, dir, f.id, { until: unix(now) + s, tries, why }) }
    const act = own ? null : actionRow((await sql('SELECT * FROM tg_actions WHERE id = ?', [f.data.action]))[0])
    const settle = async (plan, road) => {
      const absent = plan ? await absentOf(io.tools, plan) : new Set()
      const r = await settleFact(sql, dir, f, async (h) => { const m = await h.file(f.matter); return road ?? (own ? afterSaid : afterAct)(h, m, f, plan, { lang, about: { present, absent, moves: (e, x) => Boolean(e.day && e.at) && Boolean(x.entry || x.day) } }) }, now)
      for (const tool of r?.missing ?? []) await needOnce(sql, dir, io, tool, now)
      return r
    }
    let plan = f.thought
    // several ways are the person's to choose, and a letter that asks nothing needs no thought: only what an answer or a page changes does
    if (!own && f.kind === 'job' && (!act || act.gives === 'none' || (act.gives === 'branches' && f.data.result?.list?.length))) { if (await settle(null)) out.thought += 1; continue }
    if (!plan) {
      const may = await left(sql, f.matter, now)
      if (may.left <= 0) {
        const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 8)
        await holdFact(sql, dir, f.id, { until: unix(tomorrow), tries: f.tries, why: 'the day\'s cap of this matter' })
        await inMatter(sql, dir, { id: `cap:${f.matter}:${dayStart(now).toDateString()}:${may.spent}`, kind: 'cap', matter: f.matter, now }, async (h, m) => { const [text, buttons] = wordsOf(lang).cap(may.spent); await ask(h, m, { kind: 'cap', text, buttons, present }) })
        out.waits += 1
        continue
      }
      const r = await io.think('planner', await inputOf(sql, dir, file, f, now, io.about, act))
      if (!r.ok && r.byRun && !own) { await settle(null); continue }
      if (!r.ok && r.byRun) { if ((await io.run(file, f.data.text))?.ok) await settle(null, { road: 'run' }); else await wait(60, r.reason); continue }
      if (!r.ok && r.reason === 'limit') { await wait(Math.max(60, Math.ceil(((r.until ?? 0) - now.getTime()) / 1000)), 'limit'); continue }
      if (!r.ok && ['busy', 'memory'].includes(r.reason)) { await wait(60, r.reason); continue }
      plan = r.ok ? soundPlan(r.decision, { known: await knownAddresses(sql, f.matter, own ? f.data.text : '') }) : null
      if (!plan && f.tries + 1 < TRIES) { await wait(60 * 2 ** f.tries, r.ok ? 'not in the form' : r.reason, f.tries + 1); continue }
      if (plan) await keepThought(sql, dir, f.id, plan)
    }
    if (await settle(plan)) out.thought += 1
  }
}

/** An instrument a matter asked for and this node does not have: the node keeps one need of it, once. */
async function needOnce(sql, dir, io, tool, now) {
  if (!io.need || (await happened(sql, `need:${tool}`))) return
  const kept = await io.need(tool).catch(() => null)
  if (kept?.ok) await tell(sql, dir, { id: `need:${tool}`, kind: 'need', data: { tool }, now }, () => ({}))
}

async function inputOf(sql, dir, file, f, now, about, act) {
  const actions = (await sql('SELECT * FROM tg_actions WHERE matter = ? ORDER BY created_at, rowid', [file.id])).map(actionRow)
  const events = (await sql("SELECT * FROM tg_events WHERE matter = ? AND state IN ('open', 'now', 'done') ORDER BY created_at DESC, rowid DESC LIMIT 12", [file.id])).reverse().map((e) => { let place = null; try { place = JSON.parse(e.place ?? 'null') } catch { /* none */ } return { ...e, place } })
  const [question] = await sql("SELECT text FROM tg_questions WHERE matter = ? AND state = 'open' LIMIT 1", [file.id])
  const records = (await sql("SELECT kind, text FROM tg_thread_events WHERE thread = ? AND kind != 'reminder' AND status = 'done' ORDER BY at DESC, rowid DESC LIMIT 8", [file.id])).reverse()
  return plannerInput({ file, events, entries: new Map(readSchedule(dir).schedules.map((s) => [s.id, s])), question, records, actions, fact: f.kind === 'said' ? `the person said: «${f.data.text}»` : factOf(act, f), now, about })
}
