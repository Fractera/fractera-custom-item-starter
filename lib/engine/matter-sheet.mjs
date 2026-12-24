// THE ARTIFACT AND THE MAP OF A MATTER (core step 1011-11; Roma, 2026-12-24, Telegram 4293: «Artefact то самое бумажную форму где все собирается и отмечается в деле … а карта это просто карта»). What its two
// sides beside the talk are drawn from: its events by their day and hour with their places, whom they call, on which day it stands. 🔒 Counted at every reading from the calendar and the tables, nothing is kept.
import { entryOf, passed, readSchedule } from '../cron/pen.mjs'
import { dayDone } from '../day/done.mjs'
import { hourIn } from '../day/fit-words.mjs'
import { isCheck } from '../projects/clock.mjs'
import { dayAt } from './desk.mjs'
import { dayOfEvent, matterDay } from './day-of.mjs'
import { eventById, INVITE, inMatter, LIVE } from './events.mjs'
import { eventRow, questionRow } from './hand.mjs'
import { over } from './moves.mjs'
import { hold, wordsOf } from './questions.mjs'

const stamp = (day, time) => { const [y, m, d] = day.split('-').map(Number), [h, mi] = time.split(':').map(Number); return new Date(y, m - 1, d, h, mi) }
/** An event as its row: `day` null — nothing is said of its day, `time` null — no hour yet. Pure. */
export function rowOf(e, plan, { today, zone }) {
  const s = entryOf(plan, e.entry), set = Boolean(s && !isCheck(s)), at = set && !s.timeless ? stamp(dayOfEvent(plan, e, today) ?? s.start, s.time) : null, sec = at ? Math.floor(at.getTime() / 1000) : null
  return { id: e.id, title: e.title, what: e.what ?? null, done: e.state === 'done', day: at ? dayAt(at, zone) : set ? s.start : e.day ?? (e.state === 'done' && e.ended_at ? dayAt(new Date(e.ended_at * 1000), zone) : null),
    time: sec ? hourIn(sec, zone) : null, until: sec && e.minutes ? hourIn(sec + e.minutes * 60, zone) : null, place: e.place?.name ? { name: e.place.name, address: e.place.address ?? null, lat: e.place.lat ?? null, lon: e.place.lon ?? null } : null }
}
const order = (a, b) => (a.day ?? '9').localeCompare(b.day ?? '9') || (a.time ?? '99').localeCompare(b.time ?? '99')

/**
 * @param {import('./hand.mjs').Sql} sql @param {{ dir: string, id: string, zone: string, now?: Date }} q
 * @returns {Promise<{ id: string, title: string, state: string, today: string, day: string | null, draft: boolean, events: ReturnType<typeof rowOf>[], people: string[] } | null>}
 */
export async function matterSheet(sql, { dir, id, zone, now = new Date() }) {
  const [file] = await sql("SELECT id, title, state FROM tg_nodes WHERE id = ? AND kind = 'file'", [String(id)])
  if (!file) return null
  const events = (await sql("SELECT * FROM tg_events WHERE matter = ? AND state NOT IN ('cancelled', 'replaced') ORDER BY created_at, rowid", [file.id])).map(eventRow), plan = readSchedule(dir), today = dayAt(now, zone)
  const asked = (await sql("SELECT * FROM tg_questions WHERE matter = ? AND kind IN ('when', 'guests') AND state = 'answered' ORDER BY rowid", [file.id])).map(questionRow)
  // whom to call is said by the names themselves, and is no step of its own
  const at = matterDay({ file, events, plan, questions: asked.filter((q) => q.kind === 'when'), today }), rows = events.filter((e) => e.what !== INVITE).map((e) => rowOf(e, plan, { today, zone })).sort(order)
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
