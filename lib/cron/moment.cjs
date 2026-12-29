'use strict'
// THE MOMENT OF A CALENDAR ENTRY (core step 1036-3; Roma, 2026-12-29, Telegram 5894: «если пользователь ставит во Владивостоке напоминания завтра в
// 14:00 речь идёт именно о Владивостоке а что запишет сервер?»). A server in one place, its person in another, and both move: so an entry keeps the
// hour as it was SAID and the zone it was said in, and the moment is counted from them every time, here alone. Pure functions, no model, no file.
// One file for the whole node: `lib/node/moment.cjs` of the core, byte for byte in both templates and every element (`lib/cron/moment.cjs`).
//
// What an entry keeps (the file)                                    when it rings
//   by the hour    { start, time, repeat: 'once', tz }              that hour of that zone, wherever they are by then
//   by a distance  { at, start, time, repeat: 'once', tz }          `at`, the moment itself (ISO); the wall stands beside it, `tz` is that wall's
//   repeating      { start, time, repeat, tz }                      by the wall of today's zone; `tz` only says where it was made
//   of a place     { start, time, repeat, tz, of: «Лондон» }        by the clock of the place, once or every time
//   no `tz`        the code's own hours and the entries of before   by the wall of today's zone
// In memory (`onWall`) `start` and `time` always stand on the wall of today's zone and `tz` names it. Only when that is not what was said there is
// `said: { start, time, tz, shown }`, `shown` being the wall it was given on. `kept` turns it back: nobody moved the hour → what was said, moved → the
// new hour. All of it is plain JSON. Every function below takes an entry in either form.

const MINUTE = 60_000, DAY = 86_400_000
const whole = (ms) => ms - (ms % MINUTE)
const text = (w) => `${w.start} ${w.time}`

const clocks = new Map()
/** The wall of a zone at a moment. @param {number} ms @param {string} zone @returns {{ start: string, time: string }} */
function wallAt(ms, zone) {
  let clock = clocks.get(zone)
  if (!clock) clocks.set(zone, clock = new Intl.DateTimeFormat('en-CA', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }))
  const p = {}
  for (const { type, value } of clock.formatToParts(ms)) p[type] = value
  return { start: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` }
}

// ── the days of the calendar: names of days, nobody's clock ─────────────────────────────────────────────────────────────────────────────────
const noon = (day) => Date.parse(`${day}T12:00:00Z`)
/** So many days on. @param {string} day @param {number} n */
// @utc — counted from noon of a named day, so no clock can move it
const dayOn = (day, n) => new Date(noon(day) + n * DAY).toISOString().slice(0, 10)
const weekday = (day) => new Date(noon(day)).getUTCDay()
/** Is there such a day: 30 February is not. @param {string} day */
const isDay = (day) => /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(noon(day)) && dayOn(day, 0) === day

/** Does an entry fall on that day of its own calendar, the hour aside. @param {{ repeat: string, start: string, until?: string }} s @param {string} day @returns {boolean} */
function fits(s, day) {
  if (day < s.start || (s.until && day > s.until)) return false
  switch (s.repeat) {
    case 'once': return day === s.start
    case 'daily': return true
    case 'weekdays': return weekday(day) >= 1 && weekday(day) <= 5
    case 'weekly': return weekday(day) === weekday(s.start)
    case 'monthly': return day.slice(8) === s.start.slice(8)
    case 'yearly': return day.slice(5) === s.start.slice(5)
    default: return false
  }
}

// ── the hour of a zone → the moment ─────────────────────────────────────────────────────────────────────────────────────────────────────────
/** How far the wall of a zone stands from Greenwich at that moment. */
const shift = (ms, zone) => { const w = wallAt(ms, zone); return Date.parse(`${w.start}T${w.time}:00Z`) - whole(ms) }
/** The moment at which the wall of that zone shows this hour. The night the clocks go back shows it twice: the first. The night they go forward does not show it at all: the first minute that is there.
 *  @param {string} day @param {string} time @param {string} zone @returns {number} */
function momentAt(day, time, zone) {
  const want = `${day} ${time}`, as = Date.parse(`${want.replace(' ', 'T')}:00Z`)
  const both = [as - shift(as - DAY, zone), as - shift(as + DAY, zone)].sort((a, b) => a - b) // by the clock of the day before and of the day after
  const there = both.find((ms) => text(wallAt(ms, zone)) === want)
  if (there !== undefined) return there
  let [before, after] = both
  while (after - before > MINUTE) {
    const mid = before + whole((after - before) / 2)
    if (text(wallAt(mid, zone)) < want) before = mid
    else after = mid
  }
  return after
}

// ── an entry ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
/** The entry as the file keeps it: what was said, or the new hour when somebody moved it on the wall it was given on; an entry of a place stays by the clock of the place. @template {Record<string, any>} E @param {E} e @returns {E} */
function kept(e) {
  if (!e.said && !e.at) return e
  const { said, ...s } = e
  if (said && said.shown === text(e)) {
    const { shown, tz, ...hour } = said
    if (!tz) delete s.tz
    return { ...s, ...hour, ...(tz ? { tz } : {}) }
  }
  if (s.at && text(wallAt(Date.parse(s.at), s.tz)) !== text(e)) delete s.at // moved by the hour: the moment said before is no more
  return said && s.of ? { ...s, ...wallAt(momentAt(e.start, e.time, e.tz), said.tz), tz: said.tz } : s
}

/** The entry with its own wall named, so that nobody who reads it next has to know whose calendar it stood in: the core, and an element whose calendar keeps hours of the machine beside those of its person (core step 1036-8).
 *  `zone` — the wall its element lives by today, by which everything that repeats goes (null — nobody told it: an entry goes on by the zone it was made in); `bare` — the wall of an hour that was written with no zone beside it.
 *  @template {Record<string, any>} E @param {E} s @param {{ zone: string | null, bare: string }} clock @returns {E} */
function pin(s, { zone, bare }) {
  if (s.at || (s.of && s.tz)) return s
  if (s.repeat === 'once') return s.tz ? s : { ...s, tz: bare }
  return { ...s, tz: s.tz ? zone ?? s.tz : bare, of: 'wall' }
}

/** By whose wall what repeats goes: the place's, else today's. */
const zoneOf = (s, zone) => (s.of && s.tz ? s.tz : zone)

/** The moment of a one-time entry; of a repeating one — its first. @param {Record<string, any>} e @param {string} zone — the zone of today's wall @returns {number} */
function momentOf(e, zone) {
  const s = kept(e)
  if (s.at) return whole(Date.parse(s.at))
  return s.repeat === 'once' ? momentAt(s.start, s.time, s.tz ?? zone) : nextOf(s, zone, 0) ?? momentAt(s.start, s.time, zoneOf(s, zone))
}

/** The next moment it rings, this very minute counted; null — none any more. @param {Record<string, any>} e @param {string} zone @param {number} [from] ms @returns {number | null} */
function nextOf(e, zone, from = Date.now()) {
  const s = kept(e), since = whole(from)
  if (s.repeat === 'once') { const at = momentOf(s, zone); return at >= since ? at : null }
  const z = zoneOf(s, zone), here = dayOn(wallAt(since, z).start, -1)
  let day = here > s.start ? here : s.start
  for (let i = 0; i < 8 * 366 && !(s.until && day > s.until); i++, day = dayOn(day, 1)) { // 29 February comes in eight years at the latest
    if (!fits(s, day)) continue
    const at = momentAt(day, s.time, z)
    if (at >= since) return at
  }
  return null
}

/** Does it ring in this minute. @param {Record<string, any>} e @param {number | Date} minute @param {string} zone @returns {boolean} */
function dueNow(e, minute, zone) {
  const s = kept(e), now = whole(Number(minute))
  if (s.repeat === 'once') return momentOf(s, zone) === now
  const z = zoneOf(s, zone), day = wallAt(now, z).start
  return [day, dayOn(day, -1)].some((d) => fits(s, d) && momentAt(d, s.time, z) === now) // the day before: an hour before midnight that the clocks jumped over
}

/** The moment it rings on that day of today's wall, or null. An entry of a place goes by the days of the place: Monday evening of London is Tuesday in Vladivostok.
 *  @param {Record<string, any>} e @param {string} day @param {string} zone @returns {number | null} */
function onDay(e, day, zone) {
  const s = kept(e)
  if (s.repeat === 'once') { const at = momentOf(s, zone); return wallAt(at, zone).start === day ? at : null }
  if (!s.of || !s.tz) return fits(s, day) ? momentAt(day, s.time, zone) : null
  for (let n = -2; n <= 2; n++) {
    const d = dayOn(day, n)
    if (!fits(s, d)) continue
    const at = momentAt(d, s.time, s.tz)
    if (wallAt(at, zone).start === day) return at
  }
  return null
}

/** The entry on today's wall; what repeats at a place — by its next time. @template {Record<string, any>} E @param {E} e @param {string} zone @param {number} [from] ms @returns {E} */
function onWall(e, zone, from = Date.now()) {
  const s = kept(e)
  if (s.repeat !== 'once' && !s.of) return s // 08:00 is 08:00 on every wall
  const w = wallAt(s.repeat === 'once' ? momentOf(s, zone) : nextOf(s, zone, from) ?? momentOf(s, zone), zone)
  if (text(w) === text(s) && (s.tz ?? zone) === zone) return s
  return { ...s, ...w, tz: zone, said: { start: s.start, time: s.time, ...(s.tz ? { tz: s.tz } : {}), shown: text(w) } }
}

/** Do two clocks differ within a year from now: Madrid and Paris never do, Lagos and Madrid are one hour in December and two clocks in a year. @param {string} a @param {string} b @param {number} [from] ms @returns {boolean} */
function clash(a, b, from = Date.now()) {
  if (a === b) return false
  for (let i = 0; i <= 366; i++) if (shift(from + i * DAY, a) !== shift(from + i * DAY, b)) return true
  return false
}

module.exports = { MINUTE, wallAt, dayOn, isDay, fits, momentAt, kept, pin, momentOf, nextOf, dueNow, onDay, onWall, clash }
