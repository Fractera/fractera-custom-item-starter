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
/** What the tiles of the home say of a day: how many are the person's own, how many of them are closed, the first still ahead, how many have a place. */
export function factsOf(rows, now) {
  const own = rows.filter((r) => !r.itself && !r.movedTo)
  const next = own.filter((r) => !r.done && r.to > now).sort((a, b) => a.from - b.from)[0] ?? null
  return { own: own.length, done: own.filter((r) => r.done).length, next: next ? next.from : null, all: rows.length, places: own.filter((r) => r.place).length }
}
