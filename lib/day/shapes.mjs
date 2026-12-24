// A DAY AS THE ENGINE IS TOLD OF IT (core step 1009; pure): the person's matters by their numbers — a point, hours, a kind of activity — never a title, the
// name of a place, an id or whose day it is. A matter with a queue inside (Roma, 2026-12-23, Telegram 4088: «сам прием будет длиться скорее всего 10 минут
// а всё остальное время я просижу в очереди») goes out as two at one place: the waiting, `<n>w`, then the thing itself, `<n>` — two hours at a doctor's are
// ten minutes of the doctor and a queue another thing fits into. The screens keep it one matter.
import { routeOf } from './shown.mjs'
import { iso } from './ways.mjs'

/** The engine takes a hundred matters of a day. */
export const MOST = 100

/** The rows of a day the engine is asked about: where it leads, and the person's own things of a known kind with no place. */
export const partOf = (rows, now) => [...routeOf(rows, now), ...rows.filter((m) => !m.itself && !m.movedTo && !m.done && !m.point && m.what)]

/** One matter with its hours. @param {Record<string, any>} m @param {number | string} n its number @param {Record<string, any>} [more] what is said of it besides, `settled` */
export function shapesOf(m, n, more = {}) {
  const place = m.point ? { place: m.point } : {}, what = m.what ? { what: m.what } : {}
  if (!m.wait || m.wait * 60 >= m.to - m.from) return [{ id: String(n), ...place, ...what, from: iso(m.from), to: iso(m.to), ...more }]
  const turn = iso(m.from + m.wait * 60)
  return [{ id: `${n}w`, ...place, what: 'wait', from: iso(m.from), to: turn, ...more }, { id: String(n), ...place, ...what, from: turn, to: iso(m.to), ...more }]
}
/** The number behind an id of the engine's answer: «3» and «3w» are one matter. @param {unknown} id @returns {number} */
export const numberOf = (id) => Number(String(id).replace(/w$/, ''))
/** Is it the waiting of that matter. @param {unknown} id */
export const isQueue = (id) => /^\d+w$/.test(String(id))
