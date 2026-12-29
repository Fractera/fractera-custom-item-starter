// THE THREAD OF A DAY AT THIS MINUTE (core step 1006-6; pure, the phone's side of `ways.mjs`): the stops in their order, the road into each, what runs at
// the same minutes and what never came onto the map. The engine counted the roads once; what is behind, what is now and what is next the
// page says by its window's clock (`lib/clock-window.mjs`), so a minute that passes asks nobody. Everything is in the minutes of the day; `now` — −1 for a day ahead, 1441 for one behind.
import { routeOf } from './shown.mjs'

/** @typedef {{ id: string, from: number, to: number, itself?: boolean, done?: boolean, movedTo?: any, point?: any }} Matter */
/** @typedef {{ from: string | null, to: string | null, minutes: number, leave: number | null, slack: number | null, short: number, state: 'fits' | 'thin' | 'late', rough: boolean }} Trip — `leave` in minutes */

/** @template M, T @typedef {{ trip: Road<M, T>, from: number, to: number, state: 'ahead' | 'done', on: boolean, beside: M[] }} AtHome — between two roads the person is at home, `trip` — the road out again */
/** @template M, T @typedef {{ trip: T, from: M | null, to: M | null, leave: number, arrive: number, state: 'ahead' | 'thin' | 'late' | 'done', on: boolean, beside: M[] }} Road — `leave`, `arrive` in minutes */

const gone = (m, now) => Boolean(m.done || m.movedTo) || m.to <= now

/**
 * @template {Matter} M @template {Trip} T
 * @param {M[]} rows the day in its minutes @param {{ stops: string[], trips: T[] } | null} ways null — the roads are not counted (yet)
 * @param {number} now
 * @returns {{
 *   rows: { stop: M, state: 'ahead' | 'late' | 'done' | 'moved', on: boolean, beside: M[], trip: Road<M, T> | null, home: AtHome<M, T> | null }[],
 *   start: Road<M, T> | null, next: Road<M, T> | null, tight: Road<M, T> | null, verdict: 'late' | 'thin' | 'fits' | null, off: M[] }}
 *   `start` — the road out of home; a row's `trip` — the road that leaves it (home — the last one, and one before a long gap: then `home` is the time
 *   there and the road out of it); `next` — the one to set off for; `tight` — the
 *   first that does not fit, else the one with the least to spare; `off` — the person's own with no place, beside nothing
 */
export function threadOf(rows, ways, now) {
  const by = new Map(rows.map((m) => [m.id, m]))
  const route = ways ? ways.stops.map((id) => by.get(id)).filter((m) => m !== undefined) : routeOf(rows, now)
  /** @param {T | undefined} trip */
  const road = (trip) => {
    if (!trip) return null
    const from = trip.from === null ? null : by.get(trip.from) ?? null, to = trip.to === null ? null : by.get(trip.to) ?? null
    if ((trip.from !== null && !from) || (trip.to !== null && !to)) return null
    const leave = trip.leave ?? from?.to ?? 0
    const arrive = to ? to.from : leave + trip.minutes
    const behind = to ? gone(to, now) || to.from <= now : arrive <= now
    return { trip, from, to, leave, arrive, state: behind ? 'done' : trip.state === 'fits' ? 'ahead' : trip.state, on: !behind && now >= leave && (!from || gone(from, now)), beside: [] }
  }
  const trips = ways?.trips ?? []
  /** @param {Road<M, T>} into @param {Road<M, T> | null} out @returns {AtHome<M, T> | null} */
  const homeOf = (into, out) => (out && out.from === null ? { trip: out, from: into.arrive, to: out.leave, state: out.leave <= now ? 'done' : 'ahead', on: into.arrive <= now && now < out.leave, beside: [] } : null)
  const start = road(trips.find((t) => t.from === null))
  const list = route.map((stop) => {
    const into = trips.find((t) => t.to === stop.id)
    const over = gone(stop, now)
    const i = trips.findIndex((t) => t.from === stop.id), trip = road(trips[i])
    return { stop, state: stop.movedTo ? 'moved' : over ? 'done' : into?.state === 'late' && stop.from > now ? 'late' : 'ahead', on: !over && stop.from <= now, beside: [], trip, home: trip && trip.to === null ? homeOf(trip, road(trips[i + 1])) : null }
  })
  // each thing of the same minutes stands once — beside what goes on now, else the first that is not behind, else the first it meets
  const spans = [...(start ? [start] : []), ...list.flatMap((r) => [r, ...(r.trip ? [r.trip] : []), ...(r.home ? [r.home, r.home.trip] : [])])].map((x) => ('stop' in x ? { x, from: x.stop.from, to: x.stop.to } : 'arrive' in x ? { x, from: Math.min(x.leave, x.arrive), to: x.arrive } : { x, from: x.from, to: x.to }))
  const off = []
  for (const m of rows) {
    if (m.movedTo || (m.point && !m.itself)) continue
    const met = spans.filter((s) => m.from < s.to && s.from < m.to)
    const at = met.find((s) => s.x.on) ?? met.find((s) => s.x.state !== 'done' && s.x.state !== 'moved') ?? met[0]
    if (at) at.x.beside.push(m)
    else if (!m.itself && !m.done) off.push(m)
  }
  const roads = [...(start ? [start] : []), ...list.flatMap((r) => [...(r.trip ? [r.trip] : []), ...(r.home ? [r.home.trip] : [])])]
  const ahead = roads.filter((r) => r.state !== 'done')
  const bound = ahead.filter((r) => r.trip.slack !== null)
  const tight = bound.find((r) => r.state === 'late') ?? bound.find((r) => r.state === 'thin') ?? [...bound].sort((a, b) => a.trip.slack - b.trip.slack)[0] ?? null
  return { rows: list, start, next: ahead[0] ?? null, tight, verdict: tight ? (tight.state === 'ahead' ? 'fits' : tight.state) : null, off }
}
