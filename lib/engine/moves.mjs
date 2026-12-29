// WHAT THE AGENT'S COMMAND DOES TO A MATTER'S EVENTS (core step 1011-2) — each a fact of the engine: `npm run projects -- next | event | mark | state`. The same moves
// by the person's hand live beside their screens (`lib/projects/next.mjs`, `lib/day/move.mjs`, `lib/day/done.mjs`, `lib/projects/reminder-done.mjs`).
import { hourSaid } from '../cron/mark.mjs'
import { catalogOf, entryOf, moveEntry, passed } from '../cron/pen.mjs'
import { settleHour } from '../cron/place-hour.mjs'
import { getMyPlace } from '../projects/my-places.mjs'
import { bindExisting, isCheck, isQuiet, planCheck, planNext, planStep, defaultAt, switchOff, timeLost } from '../projects/clock.mjs'
import { offPlaces, stateIs } from '../projects/next.mjs'
import { newId, STATES, STATUSES } from '../projects/threads.mjs'
import { joinPlace } from '../projects/where.mjs'
import { endEvent, eventById, eventOfEntry, inMatter, lastLead, lead, leadOf, LIVE, ofEntry } from './events.mjs'
import { news } from './questions.mjs'

const CLOSED = new Set(['done', 'cancelled'])
const none = (id) => new Error(`no matter «${String(id ?? '').slice(0, 40)}» in this element`)
const clip = (v, n) => String(v ?? '').replace(/\r\n/g, '\n').trim().slice(0, n) || null

/** A planned row and its event together: planned → active → done. A done one never rings again. → the ids switched off */
export async function stepIs(h, file, id, status, { got = null, result = null } = {}) {
  const ev = eventById(await h.events(file.id), id)
  await h.mark(file, id, { status, ...(got ? { got } : {}), ...(result ? { result } : {}) })
  if (status === 'done') endEvent(h, ev, 'done')
  else if (ev) h.eventIs(ev, { state: status === 'active' ? 'now' : 'open', ended_at: null })
  return status === 'done' ? switchOff(h.plan, { thread: file.id, step: id, now: h.now }) : []
}

/** An event of the loop is over: what it leads or plans follows it, its hour rings no more. */
export async function over(h, file, ev, state) {
  if (!ev || !LIVE.has(ev.state)) return
  if (ev.lead) { const s = entryOf(h.plan, ev.entry); if (s && !passed(s, h.now)) s.enabled = false; await lead(h, file, { step: null, end: state }); return }
  if (state === 'done') { await stepIs(h, file, ev.id, 'done'); return }
  // the planned row goes with it: left «planned», it would be taken in as an event that still lives
  await h.mark(file, ev.id, { status: 'done', kind: 'cancelled' })
  switchOff(h.plan, { thread: file.id, step: ev.id, now: h.now })
  endEvent(h, ev, state)
}

/** `next <matter> "<the event>" --at`: the event that leads the matter stands at this hour. `input` — clock.planNext's; `keepAt` — the point of its place: a circle that holds
 *  it stays. → { file, entry, dropped, ended } */
export const leadAt = (sql, dir, id, input, { keepAt = null, now = new Date() } = {}) => inMatter(sql, dir, { kind: 'next', matter: id, now }, async (h, file) => {
  if (!file) throw none(id)
  return leadIn(h, file, input, { keepAt })
})
/** The same inside a fact. */
export async function leadIn(h, file, input, { keepAt = null } = {}) {
  const { entry, dropped } = planNext(h.plan, file, input, { events: catalogOf(h.dir), now: h.now })
  await lead(h, file, { step: input.step, entry })
  return { file, entry, dropped, ended: await offPlaces(h, file, { kinds: ['plan'], why: 'time', keepAt }) }
}

/** `next <matter> "<the event>"` with no hour: it leads and waits; `entry` — an entry written before joins it. → { id, next_step, next_entry } */
export const leadWaits = (sql, dir, id, { step, entry = null }, now = new Date()) => inMatter(sql, dir, { kind: 'next', matter: id, now }, async (h, file) => {
  if (!file) throw none(id)
  await lead(h, file, { step, entry: entry ? bindExisting(h.plan, entry, { thread: file.id, project: file.project }) : undefined })
  return { id: file.id, next_step: file.next_step, next_entry: file.next_entry }
})

/** `next <matter> --clear`: nothing leads it; a matter that goes on holds its check (914), a closed or a quiet one holds nothing. → { file, before, check, ended } */
export const leadEnds = (sql, dir, id, now = new Date()) => inMatter(sql, dir, { kind: 'next', matter: id, now }, async (h, file) => {
  if (!file) throw none(id)
  const before = file.next_entry, silent = CLOSED.has(file.state) || isQuiet(file)
  const ended = await offPlaces(h, file, { kinds: ['plan'], why: 'time' })
  const check = silent ? null : planCheck(h.plan, file, { at: defaultAt(now) }, { events: catalogOf(dir), now }).entry
  await lead(h, file, { step: null, entry: check ?? undefined })
  return { file, before, check, ended }
})

/**
 * `event <matter> "<words>"`: an event of the matter beside the one that leads it, with its hour (`at`) or waiting for one. `fields` — the row the screens read (threads.recordRow);
 * `hour` — clock.planStep's input, or null; `entry` — an entry written before joins it; `spot` — its place `{ name, lat?, lon? }`. → { id, file, entry }
 */
export const addPlanned = (sql, dir, matter, fields, { hour = null, entry = null, spot = null, now = new Date() } = {}) => inMatter(sql, dir, { kind: 'event', matter, now }, async (h, file) => {
  if (!file) throw none(matter)
  return plannedIn(h, file, fields, { hour, entry, spot })
})
/** The same inside a fact. */
export async function plannedIn(h, file, fields, { hour = null, entry = null, spot = null } = {}) {
  const born = hour ? planStep(h.plan, file, { ...hour, text: fields.text }, { events: catalogOf(h.dir), now: h.now }) : { stepId: newId(), entry: null }
  if (entry) born.entry = bindExisting(h.plan, entry, { thread: file.id, step: born.stepId, project: file.project })
  const status = fields.status ?? 'planned', s = born.entry
  await h.record(file, { ...fields, id: born.stepId, status, entry: s?.id ?? null })
  await h.event(file, { id: born.stepId, title: fields.text, state: status === 'active' ? 'now' : status === 'done' ? 'done' : 'open', ...(s ? ofEntry(s) : {}), ...(status === 'done' ? { ended_at: h.at } : {}) })
  if (spot) h.also('places', { event: born.stepId, thread: file.id, name: spot.name, lat: spot.lat ?? null, lon: spot.lon ?? null, source: spot.lat === undefined ? 'said' : 'my-place', at: h.at })
  return { id: born.stepId, file, entry: s }
}

/** `mark <event> planned|active|done`. → { id, status, thread, off } */
export async function markEvent(sql, dir, id, status, { got, result } = {}, now = new Date()) {
  if (!STATUSES.includes(status)) throw new Error(`the status is one of ${STATUSES.join(' | ')}`)
  const row = (await sql('SELECT thread FROM tg_thread_events WHERE id = ?', [String(id ?? '')]))[0]
  if (!row) throw new Error(`no event «${id}» in this element`)
  return inMatter(sql, dir, { kind: 'mark', matter: row.thread, data: { event: id, status }, now }, async (h, file) => {
    if (!file) throw none(row.thread)
    return { id, status, thread: file.id, off: await stepIs(h, file, id, status, { got: clip(got, 2000), result: clip(result, 2000) }) }
  })
}

/** `state <matter> open|waiting|done|cancelled`: a closed one rings no more; one opened again holds its check when its own hour will not come (914). → { id, state, off, places, check } */
export const matterState = (sql, dir, id, state, why, now = new Date()) => inMatter(sql, dir, { kind: 'state', matter: id, data: { state }, now }, async (h, file) => {
  if (!STATES.includes(state)) throw new Error(`the state is one of ${STATES.join(' | ')}`)
  if (!file) throw none(id)
  const closed = CLOSED.has(state)
  const off = closed ? switchOff(h.plan, { thread: file.id, now }) : []
  await stateIs(h, file, state, why)
  const places = closed ? await offPlaces(h, file, { kinds: ['plan'], why: state }) : []
  let check = null
  if (state === 'open') {
    const own = entryOf(h.plan, file.next_entry)
    if (!own || own.enabled === false || timeLost(h.plan, file, now)) {
      check = planCheck(h.plan, file, { at: defaultAt(now) }, { events: catalogOf(dir), now }).entry
      const events = await h.events(file.id), last = leadOf(events) ? null : lastLead(events, file.next_step)
      if (last) h.eventIs(last, { state: 'open', ended_at: null, entry: null }) // what led it goes on, its old hour is history
      await lead(h, file, { step: file.next_step, entry: check })
    }
  }
  return { id: file.id, state, off, places, check }
})

/** A plan by place went off by the person's word: its words lead the matter no more. */
export const placeEnds = (sql, dir, reminder, now = new Date()) => inMatter(sql, dir, { kind: 'place-off', matter: reminder.thread, now }, async (h, file) => {
  if (reminder.kind === 'plan' && file && !file.next_entry && file.next_step === reminder.words.replace(/\s+/g, ' ').trim().slice(0, 300)) await lead(h, file, { step: null })
  h.alsoIs('near', reminder.id, { state: 'off', off_why: 'off', updated_at: h.at })
  return {}
})

/** The place of an event is known now: an hour they said before that is read again by the clock of that place, and they hear both hours (core step 1036-7). → did it move */
export async function settleIn(h, file, ev, place, { lang = 'ru', present = true } = {}) {
  const own = entryOf(h.plan, ev?.entry), to = own && own.enabled !== false && !isCheck(own) && !passed(own, h.now) ? settleHour(own, place, { lang, now: h.now.getTime() }) : null
  if (!to) return false
  moveEntry(own, to, h.now)
  h.eventIs(ev, { ...ofEntry(own), day: own.start })
  await news(h, file, `«${ev.title}»: ${hourSaid(own, { lang })}`, { present })
  return true
}

/** The person kept the place they were asked about (993-9): the events of this matter that named it in words take it, and its clock. → the ids of the entries */
export const placeJoins = (sql, dir, matter, { said, place, lang = 'ru' }, now = new Date()) => inMatter(sql, dir, { kind: 'place-kept', matter, now }, async (h, file) => {
  const waited = h.plan.schedules.filter((s) => s.thread === matter && s.place && !s.place.id).map((s) => s.id)
  joinPlace(h.plan, { thread: matter, said, place })
  const took = h.plan.schedules.filter((s) => waited.includes(s.id) && s.place?.id === place.id)
  const point = took.length ? await getMyPlace(sql, place.id).catch(() => null) : null
  if (file) for (const s of took) { const ev = eventOfEntry(await h.events(file.id), s.id); if (ev) { h.eventIs(ev, { place: s.place }); await settleIn(h, file, ev, point, { lang }) } }
  return took.map((s) => s.id)
})

const names = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n)
/** Every word that begins with `from` and has at most three letters of an ending gives way to `to`: «трактор», «трактора», «тракторе» → «Fractera». Pure. */
export function swapped(text, from, to) {
  const word = names(from, 80).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return word ? String(text ?? '').replace(new RegExp(`(?<![\\p{L}\\p{N}])${word}\\p{L}{0,3}(?![\\p{L}\\p{N}])`, 'giu'), () => names(to, 80)) : text
}
/**
 * `rename`: a name that was heard wrong is set right wherever it is still read — the matter, its events ahead, their planned rows, their entries on the calendar and what those will say.
 * `title` — the matter's new name (the event that wore the old one wears it too); `from`, `to` — one word instead of another everywhere. 🔒 The history and the talk stay as they were said.
 * → { before, title, events } — how many events changed; null — nothing had this name
 */
export const renamed = (sql, dir, id, q, { lang = 'ru', now = new Date() } = {}) => inMatter(sql, dir, { kind: 'rename', matter: id, now }, async (h, file) => { if (!file) throw none(id); return renameIn(h, file, q) })
/** The same inside a hand. */
export async function renameIn(h, file, { title = null, from = null, to = null }) {
  const before = file.title, whole = names(title, 160), next = (v) => (whole ? (v === before ? whole : v) : swapped(v, from, to))
  if (!whole && !(names(from, 80) && names(to, 80))) throw new Error('a new name, or --from "<the wrong word>" --to "<the right one>"')
  let n = 0
  for (const ev of await h.events(file.id)) {
    const name = LIVE.has(ev.state) ? next(ev.title) : ev.title
    if (name === ev.title) continue
    if (!ev.lead) await h.mark(file, ev.id, { text: name })
    h.eventIs(ev, { title: name, ...(ev.words ? { words: next(ev.words) } : {}) }); n += 1
  }
  let bells = 0
  for (const s of h.plan.schedules) {
    if (s.thread !== file.id || passed(s, h.now)) continue
    // the check wears the matter's name inside its own words, so a whole new name goes in by its place there
    const line = (v) => (typeof v !== 'string' ? v : whole ? v.split(before).join(whole) : swapped(v, from, to)), name = line(s.name), message = line(s.message)
    if (name !== s.name || message !== s.message) { s.name = name; if (message !== undefined) s.message = message; bells += 1 }
  }
  // a question that waits asks about the right thing
  for (const q of await h.questions(file.id)) if (q.state === 'open') { const text = whole ? String(q.text).split(before).join(whole) : swapped(q.text, from, to); if (text !== q.text) h.questionIs(q, { text }) }
  const step = file.next_step ? next(file.next_step) : null, called = next(before)
  if (!n && !bells && called === before && step === file.next_step) return null
  h.matterIs(file, { title: called, ...(step !== file.next_step ? { next_step: step } : {}) })
  await h.record(file, { kind: 'decided', text: whole || called !== before ? `«${before}» → «${called}»` : `«${names(from, 80)}» → «${names(to, 80)}»` })
  return { before, title: called, events: n }
}
const FIX = /(?:^|[^\p{L}])(?:не|not|no|nicht)\s+(?:the\s+|el\s+|la\s+)?(\p{L}{3,})\s*,?\s*(?:а|but|sino|sondern)\s+(?:the\s+|el\s+|la\s+)?(\p{L}{2,})/iu
/**
 * «Только не трактора, а Фрактера»: the person corrects a word that a voice heard wrong → { from, to } with `from` bare of its ending; null — no such words. Pure.
 * ✗ 24 December 2026, Roma: the planner wrote a second meeting under the right name beside the first one.
 */
export function corrected(text) {
  const [, was, to] = FIX.exec(String(text ?? '')) ?? []
  return was ? { from: was.length > 4 ? was.replace(/[аеёиоуыэюяьaeiouy]$/iu, '') : was, to } : null
}
/** An event gets the name a head gave it: the same thing, its words in their right form. */
export async function callIt(h, file, ev, title) {
  if (!ev.lead) await h.mark(file, ev.id, { text: title })
  else h.matterIs(file, { next_step: title })
  h.eventIs(ev, { title })
  const s = entryOf(h.plan, ev.entry)
  if (s && !passed(s, h.now)) s.name = title
}
