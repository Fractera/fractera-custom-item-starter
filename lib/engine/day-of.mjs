// ON WHICH DAY A MATTER STANDS (core step 1011-11; Roma, 2026-12-24, Telegram 4293). A matter is agreed on Thursday and is for Saturday: on Thursday «барбекю, суббота» reads as a mistake. So:
// 1) while not one event of it is agreed, its card stands TODAY under the words «Предварительный план» — nobody knows yet whether it begins on Saturday, on Friday or this very evening;
// 2) the first event agreed takes the words away, and the card stands on the day of the matter's nearest event — it leaves today by itself; 3) 🔒 it never leaves before it stands somewhere else.
// 4) a tick is no silence (the old matters of a node, found on 24 Dec): everything done — the card stays on its last day and says so, «Время прошло» is asked only about an hour nobody spoke of. Hours that gave way
// to others before the engine was there are history and stand on no day.
// 🔒 One card, one day, at any moment: nothing is moved, copied or deleted — the day is COUNTED at every reading from the calendar and the events. Pure.
import { isCheck } from '../projects/clock.mjs'
import { entryOf } from '../cron/pen.mjs'
import { occursOn, ymd } from '../cron/occurs.mjs'
import { eventRow, questionRow } from './hand.mjs'
import { LIVE, MIND } from './events.mjs'

const CLOSED = new Set(['done', 'cancelled'])
/** The day of an event by the calendar; one with no hour — the day that was said. A repeating one — its next. */
export function dayOfEvent(plan, e, today) {
  const s = entryOf(plan, e.entry)
  if (!s || s.enabled === false || isCheck(s)) return e.day ?? null
  if (s.repeat === 'once' || !s.repeat) return s.start
  const [y, m, d] = (s.start > today ? s.start : today).split('-').map(Number)
  for (let i = 0; i < 366; i++) { const at = new Date(y, m - 1, d + i); if (occursOn(s, at)) return ymd(at) }
  return s.start
}
/** An event is agreed: it has its hour on the calendar, it happened, or they named its day when they were asked. */
const agreed = (plan, e, asked) => { const s = entryOf(plan, e.entry); return e.state === 'done' || Boolean(s && s.enabled !== false && !isCheck(s)) || Boolean(e.day && asked.some((q) => q.kind === 'when' && q.about?.event === e.id && q.state === 'answered' && !['later', 'any'].includes(q.answer))) }

/**
 * The one day this matter's card stands on. @param {{ file: { state: string }, events: any[], plan: any, questions?: any[], today: string }} q
 * @returns {{ day: string | null, draft: boolean, late?: true }} `draft` — «Предварительный план»; `late` — its hour is behind and nobody said what became of it; null — closed with no day of its own, or nothing in it is wanted
 */
export function matterDay({ file, events, plan, questions = [], today }) {
  const real = events.filter((e) => !MIND.has(e.what)), dated = real.filter((e) => agreed(plan, e, questions))
  const ended = () => dated.filter((e) => e.state === 'done').map((e) => dayOfEvent(plan, e, today) ?? (e.ended_at ? ymd(new Date(e.ended_at * 1000)) : null)).filter(Boolean).sort().at(-1) ?? null
  if (CLOSED.has(file.state)) return { day: ended(), draft: false }
  if (!events.some((e) => e.state !== 'replaced')) return { day: null, draft: false }
  if (!dated.length) return { day: today, draft: true }
  // what is still wanted, a decision too, keeps the matter in the day they are in
  if (!events.some((e) => LIVE.has(e.state))) return { day: ended() ?? today, draft: false }
  const days = real.filter((e) => LIVE.has(e.state)).map((e) => dayOfEvent(plan, e, today)).filter(Boolean).sort(), ahead = days.find((d) => d >= today)
  return ahead ? { day: ahead, draft: false } : { day: today, draft: false, ...(days.length ? { late: true } : {}) }
}

/** Every matter with its events and the day of its card, read once. */
async function daysOf(sql, plan, today) {
  const files = await sql("SELECT * FROM tg_nodes WHERE kind = 'file' AND id IN (SELECT DISTINCT matter FROM tg_events)", [])
  const by = (rows) => rows.reduce((m, r) => { (m[r.matter] ??= []).push(r); return m }, {})
  const events = by((await sql('SELECT * FROM tg_events ORDER BY created_at, rowid', [])).map(eventRow)), asked = by((await sql("SELECT * FROM tg_questions WHERE kind = 'when' AND state = 'answered'", [])).map(questionRow))
  return files.map((file) => ({ file, events: events[file.id] ?? [], at: matterDay({ file, events: events[file.id] ?? [], plan, questions: asked[file.id] ?? [], today }) }))
}
/** The matters whose card stands on this day. A day behind holds no draft: it went on with today. → [{ id, title, draft, late? }] */
export const cardsOn = async (sql, plan, { day, today }) => cardsIn(await daysOf(sql, plan, today), day)
const cardsIn = (all, day) => all.filter((x) => x.at.day === day).map(({ file, at }) => ({ id: file.id, title: file.title, draft: at.draft, ...(at.late ? { late: true } : {}) }))
/**
 * A day of the plan: its cards, and what else stands on it — an event of a matter whose one card is on another day (Roma, 24 December 2026, 4345, 4350, 4354: «его нет в субботу никакого события»). One card for a
 * matter as before; but a day where something of it happens is never empty. A wished day counts too, while the card is still a preliminary one of today.
 * → { cards, stands: [{ file, event, card }] } — `card` the day its card stands on
 */
export async function dayStands(sql, plan, { day, today }) {
  const all = await daysOf(sql, plan, today)
  const stands = all.filter((x) => x.at.day && x.at.day !== day && x.file.state !== 'cancelled').flatMap(({ file, events, at }) => events.filter((e) => !MIND.has(e.what) && (LIVE.has(e.state) || e.state === 'done') && dayOfEvent(plan, e, today) === day).map((event) => ({ file, event, card: at.day })))
  return { cards: cardsIn(all, day), stands }
}
