// THE ARTIFACT AND THE MAP OF A MATTER (core step 1011-11; Roma, 2026-12-24, Telegram 4293: «Artefact то самое бумажную форму где все собирается и отмечается в деле … а карта это просто карта»). What its two
// sides beside the talk are drawn from: its events by their day and hour with their places, whom they call, on which day it stands. 🔒 Counted at every reading from the calendar and the tables, nothing is kept.
import { entryOf, hourAs, passed, readSchedule } from '../cron/pen.mjs'
import { dayDone } from '../day/done.mjs'
import { hourIn } from '../day/fit-words.mjs'
import { isCheck } from '../projects/clock.mjs'
import { dayAt } from './desk.mjs'
import { dayOfEvent, matterDay } from './day-of.mjs'
import { eventById, INVITE, inMatter, leadOf, LIVE } from './events.mjs'
import { eventRow, questionRow } from './hand.mjs'
import { over, plannedIn } from './moves.mjs'
import { hold, wordsOf } from './questions.mjs'

const stamp = (day, time) => { const [y, m, d] = day.split('-').map(Number), [h, mi] = time.split(':').map(Number); return new Date(y, m - 1, d, h, mi) }
/** An event as its row: `day` null — nothing is said of its day, `time` null — no hour yet; `mark` — how the screen says by whose clock an entry lives (1036-5). Pure. */
export function rowOf(e, plan, { today, zone, mark = null }) {
  const s = entryOf(plan, e.entry), set = Boolean(s && !isCheck(s)), at = set && !s.timeless ? stamp(dayOfEvent(plan, e, today) ?? s.start, s.time) : null, sec = at ? Math.floor(at.getTime() / 1000) : null
  return { id: e.id, title: e.title, what: e.what ?? null, done: e.state === 'done', doneAt: e.state === 'done' ? e.ended_at ?? null : null, day: at ? dayAt(at, zone) : set ? s.start : e.day ?? (e.state === 'done' && e.ended_at ? dayAt(new Date(e.ended_at * 1000), zone) : null),
    time: sec ? hourIn(sec, zone) : null, mark: sec && mark ? mark(s) : null, until: sec && e.minutes ? hourIn(sec + e.minutes * 60, zone) : null, place: e.place?.name ? { name: e.place.name, address: e.place.address ?? null, lat: e.place.lat ?? null, lon: e.place.lon ?? null } : null }
}
const order = (a, b) => (a.day ?? '9').localeCompare(b.day ?? '9') || (a.time ?? '99').localeCompare(b.time ?? '99')

/**
 * @param {import('./hand.mjs').Sql} sql @param {{ dir: string, id: string, zone: string, now?: Date, mark?: ((s: Record<string, any>) => string | null) | null }} q
 * @returns {Promise<{ id: string, title: string, state: string, today: string, day: string | null, draft: boolean, events: ReturnType<typeof rowOf>[], people: string[] } | null>}
 */
export async function matterSheet(sql, { dir, id, zone, now = new Date(), mark = null }) {
  const [file] = await sql("SELECT id, title, state FROM tg_nodes WHERE id = ? AND kind = 'file'", [String(id)])
  if (!file) return null
  const events = (await sql("SELECT * FROM tg_events WHERE matter = ? AND state NOT IN ('cancelled', 'replaced') ORDER BY created_at, rowid", [file.id])).map(eventRow), plan = readSchedule(dir), today = dayAt(now, zone)
  const asked = (await sql("SELECT * FROM tg_questions WHERE matter = ? AND kind IN ('when', 'guests') AND state = 'answered' ORDER BY rowid", [file.id])).map(questionRow)
  // whom to call is said by the names themselves, and is no step of its own
  const at = matterDay({ file, events, plan, questions: asked.filter((q) => q.kind === 'when'), today }), rows = events.filter((e) => e.what !== INVITE).map((e) => rowOf(e, plan, { today, zone, mark })).sort(order)
  return { id: file.id, title: file.title, state: file.state, today, day: at.day, draft: at.draft, events: rows, people: asked.findLast((q) => q.kind === 'guests')?.about?.called ?? [] }
}

/** A tick on the sheet: the event is done. One with its hour goes the way of the day's own «Выполнено», one that waits for an hour is closed here. → { ok, why? } */
export async function tickEvent(sql, dir, { matter, event, zone, lang = 'ru', now = new Date() }) {
  const e = eventRow((await sql('SELECT * FROM tg_events WHERE id = ? AND matter = ?', [String(event), String(matter)]))[0])
  if (!e || !LIVE.has(e.state)) return { ok: false, why: 'gone' }
  const plan = readSchedule(dir), s = entryOf(plan, e.entry)
  if (s && s.enabled !== false && !isCheck(s) && (s.repeat !== 'once' || !passed(s, now))) {
    const r = await dayDone(sql, dir, { entry: s.id, from: Math.floor(stamp(dayOfEvent(plan, e, dayAt(now, zone)) ?? s.start, '00:00').getTime() / 1000), lang, now })
    return { ok: r.did !== null || r.why === 'done', ...(r.why ? { why: r.why } : {}) }
  }
  return inMatter(sql, dir, { kind: 'tick', matter: String(matter), data: { event: e.id }, now }, async (h, file) => {
    const mine = file && eventById(await h.events(file.id), e.id)
    if (!mine || !LIVE.has(mine.state)) return { ok: false, why: 'gone' }
    await h.record(file, { kind: 'decided', text: wordsOf(lang).did(mine.title) })
    await over(h, file, mine, 'done')
    await hold(h, file, { lang, present: true })
    return { ok: true }
  })
}

/**
 * A tick taken back (Roma, 24 December 2026, Telegram 4345: one touch closed tomorrow's work, and nothing could bring it back). The event lives again with the hour it had, its bell rings, the matter is held
 * by it as before. The history keeps both: that it was done and that it was not. A matter that is closed is opened in its own talk, not here. → { ok, why? }
 */
export const untickEvent = (sql, dir, { matter, event, lang = 'ru', now = new Date() }) => inMatter(sql, dir, { kind: 'untick', matter: String(matter), data: { event: String(event) }, now }, async (h, file) => {
  const ev = file && !['done', 'cancelled'].includes(file.state) ? eventById(await h.events(file.id), String(event)) : null
  if (!ev || ev.state !== 'done') return { ok: false, why: ev ? 'open' : 'gone' }
  const s = entryOf(h.plan, ev.entry), ahead = s && !isCheck(s) && !passed(s, h.now), other = leadOf(await h.events(file.id))
  // the words that closed it name its entry, and the day would read it as done for ever
  if (s) for (const r of await h.sql("SELECT id FROM tg_thread_events WHERE thread = ? AND entry = ? AND kind = 'decided'", [file.id, s.id])) if (r.id !== ev.id) await h.mark(file, r.id, { entry: null })
  await h.record(file, { kind: 'decided', text: wordsOf(lang).undid(ev.title) })
  if (!ev.lead) await h.mark(file, ev.id, { status: 'planned' })
  else if (!other) {
    h.matterIs(file, { next_step: ev.title, ...(ahead ? { next_entry: s.id } : {}) })
    if (ahead) h.plan.schedules = h.plan.schedules.filter((x) => !(x.thread === file.id && isCheck(x)))
  } else { // another event leads by now: this one stands beside it
    if (s) h.plan.schedules = h.plan.schedules.filter((x) => x !== s)
    const fresh = await plannedIn(h, file, { kind: 'decided', text: ev.title }, { hour: ahead ? { at: hourAs(s), ...(s.repeat === 'once' ? {} : { repeat: s.repeat }), ...(s.minutes ? { minutes: s.minutes } : {}), ...(s.what ? { what: s.what } : {}), ...(s.place ? { place: s.place } : {}) } : null })
    h.eventIs(ev, { state: 'replaced', next: fresh.id })
    await hold(h, file, { lang, present: true })
    return { ok: true }
  }
  if (s && !isCheck(s)) s.enabled = true
  h.eventIs(ev, { state: 'open', ended_at: null })
  await hold(h, file, { lang, present: true })
  return { ok: true }
})
/** The same from a row of a day: `entry` — its entry of the calendar, `from` — the first second of that day; a repeating one is taken back for this day alone. → { ok, why? } */
export async function dayUndone(sql, dir, { entry, from, lang = 'ru', now = new Date() }) {
  const s = entryOf(readSchedule(dir), entry)
  if (!s?.thread || isCheck(s)) return { ok: false, why: 'no-entry' }
  if (s.repeat === 'once') {
    const [ev] = await sql("SELECT id FROM tg_events WHERE entry = ? AND matter = ? AND state = 'done' ORDER BY rowid DESC LIMIT 1", [s.id, s.thread])
    return ev ? untickEvent(sql, dir, { matter: s.thread, event: ev.id, lang, now }) : { ok: false, why: 'open' }
  }
  return inMatter(sql, dir, { kind: 'untick', matter: s.thread, data: { entry: s.id }, now }, async (h, file) => {
    const said = file ? await h.sql("SELECT id FROM tg_thread_events WHERE thread = ? AND entry = ? AND kind = 'decided' AND at >= ? AND at < ?", [file.id, s.id, from, from + 86_400]) : []
    for (const r of said) await h.mark(file, r.id, { entry: null })
    if (said.length) await h.record(file, { kind: 'decided', text: wordsOf(lang).undid(s.name) })
    return said.length ? { ok: true } : { ok: false, why: 'open' }
  })
}
