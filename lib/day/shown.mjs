// A DAY AS THE PHONE SHOWS IT (core step 1006-2; pure, the browser's side of `day.mjs`): the door speaks in seconds, the screens in the minutes
// of the day on this phone's wall. The day's edges are the phone's own midnights, so another zone and a day of 23 or 25 hours need no rule.
import { dateOf } from '../day-words.mjs'

const unix = (d) => Math.floor(d.getTime() / 1000)
/** The span of a day `YYYY-MM-DD` on this wall, the end not in it. */
export function spanOf(iso) {
  const d = dateOf(iso)
  return { from: unix(d), to: unix(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) }
}
/** The span the calendar's dots are asked for: from the first day of the month before to the end of the month after the next. */
export function monthsOf(iso) {
  const d = dateOf(iso)
  return { from: unix(new Date(d.getFullYear(), d.getMonth() - 1, 1)), to: unix(new Date(d.getFullYear(), d.getMonth() + 3, 1)) }
}
/** A moment as a minute of this day: before it — 0, after it — 1440. */
export function minuteIn(at, { from, to }) {
  if (at <= from) return 0
  if (at >= to) return 1440
  const d = new Date(at * 1000)
  return d.getHours() * 60 + d.getMinutes()
}
/** The rows of a day in its minutes; a row is never thinner than a minute. @template {{ from: number, to: number, leave?: number }} R @param {R[]} rows @returns {R[]} */
export const inMinutes = (rows, span) => rows.map((r) => {
  const from = Math.min(minuteIn(r.from, span), 1439)
  return { ...r, from, to: Math.max(minuteIn(r.to, span), from + 1), ...(r.leave === undefined ? {} : { leave: minuteIn(r.leave, span) }) }
})
/** What the tiles of the home say of a day: the person's own — how many, how many of them have a minute, how many
 *  are closed, the one that runs or comes next, how many have a place — and how many run without them. A moved one is counted where it stands now, a check of the code nowhere.
 *  @param {{ matters: Record<string, any>[], timeless: Record<string, any>[] }} day @param {number} now unix seconds */
export function factsOf({ matters, timeless: all }, now) {
  const timeless = all.filter((r) => !r.check)
  const own = matters.filter((r) => !r.itself && !r.movedTo)
  const next = own.filter((r) => !r.done && r.to > now).sort((a, b) => a.from - b.from)[0] ?? null
  return {
    own: own.length + timeless.length, timed: own.length, done: [...own, ...timeless].filter((r) => r.done).length, itself: matters.filter((r) => r.itself).length,
    next: next ? { from: next.from, to: next.to, on: next.from <= now } : null, places: own.filter((r) => r.place).length,
  }
}

/** Does it run at this minute; a moved one stands at another. @param {Record<string, any>} m @param {number} at @returns {boolean} */
export const runsAt = (m, at) => !m.movedTo && m.from <= at && at < m.to
/** The matter that needs the person at this minute: an open one before a closed one; of several the longest — a call beside a visit is the small
 *  thing. @template {{ from: number, to: number, itself?: boolean, done?: boolean, movedTo?: any }} M @param {M[]} rows @param {number} at @returns {M | null} */
export const ownAt = (rows, at) => rows.filter((m) => !m.itself && runsAt(m, at))
  .sort((a, b) => Number(Boolean(a.done)) - Number(Boolean(b.done)) || (b.to - b.from) - (a.to - a.from))[0] ?? null
/** The next matter of the person's after this minute. @template {{ from: number, itself?: boolean, done?: boolean, movedTo?: any }} M @param {M[]} rows @param {number} at @returns {M | null} */
export const nextAfter = (rows, at) => rows.find((m) => !m.itself && !m.movedTo && !m.done && m.from > at) ?? null
/** The minute a day opens at: now — today; another day — the first matter of the person's, else the first of all, else nine in the morning.
 *  @param {Record<string, any>[]} rows @param {number | null} now @returns {number} */
export function openAt(rows, now) {
  if (now !== null) return now
  return (rows.find((m) => !m.itself && !m.movedTo) ?? rows[0])?.from ?? 540
}
/** The dots of the dial — the person's own, one for a minute; a dot is past when everything of its minute is closed or over.
 *  @param {Record<string, any>[]} rows @param {(to: number) => boolean} over is this minute behind @returns {{ at: number, past: boolean }[]} */
export function dotsOf(rows, over) {
  const dots = new Map()
  for (const m of rows) if (!m.itself && !m.movedTo) dots.set(m.from, (dots.get(m.from) ?? true) && Boolean(m.done || over(m.to)))
  return [...dots].sort((a, b) => a[0] - b[0]).map(([at, past]) => ({ at, past }))
}
/** Where a day leads, in its order: the person's matters with a point on the map. A moved one stays — its minute had come, the road goes on from
 *  there; one closed before its minute does not: nobody goes there any more. `now` — in the rows' own units; a day behind has no such one.
 *  @template {{ from: number, itself?: boolean, done?: boolean, movedTo?: any, point?: any }} M @param {M[]} rows @param {number} [now] @returns {M[]} */
export const routeOf = (rows, now = Infinity) => rows.filter((m) => !m.itself && m.point && !(m.done && m.from > now))
/** The stops of a day; a stop's number is its place here, from one. A moved one has no number: it stands at another minute.
 *  @template {{ from: number, itself?: boolean, done?: boolean, movedTo?: any, point?: any }} M @param {M[]} rows @param {number} [now] @returns {M[]} */
export const stopsOf = (rows, now) => routeOf(rows, now).filter((m) => !m.movedTo)
/** Where the person comes from to a stop: the one before it this day; null — from home.
 *  @template {{ from: number, itself?: boolean, done?: boolean, movedTo?: any, point?: any }} M @param {M[]} rows @param {M} m @param {number} [now] @returns {M | null} */
export const stopBefore = (rows, m, now) => routeOf(rows, now).filter((s) => s !== m && s.from < m.from).at(-1) ?? null
