// DOES IT FIT — ASKED BEFORE A TIME IS SET (core step 1009; Roma, 2026-12-23, Telegram 4067, 4069: «могу ли я быть уверенным что при планировании ты
// в полной мере используешь взаимодействия с Геохрон?»). A matter about to stand at a minute is laid into its day and the node's engine of time and
// place answers: can the person be there, what stands against it, when to leave, the nearest times that fit. The question is asked by the command and
// by the door that set a time, never left to a model's memory. 🔒 The person's time is theirs: it is set as they said, and the answer is told beside it.
// What leaves this element: points, hours, kinds of activity (`kinds.mjs`) and how the person goes — never a title, a place's name or an id.
import { zoneNow } from '../clock.mjs'
import { readSchedule } from '../cron/pen.mjs'
import { countDay } from '../maps/engine.mjs'
import { roadKept } from '../maps/road.mjs'
import { ALONE, listMyPlaces } from '../projects/my-places.mjs'
import { pointOf } from '../projects/geo.mjs'
import { dayOf } from './day.mjs'
import { MOST, numberOf, partOf, shapesOf } from './shapes.mjs'
import { frameOf, iso, unix } from './ways.mjs'

/** The hours of a day the person is up: nothing is offered outside them. */
export const AWAKE = { from: '08:00', to: '22:00' }

/** @typedef {{ title: string, from: number, to: number, place: string | null } | null} Beside null — home */
/** @typedef {{ ok: true, fits: boolean, why: 'late' | 'thin' | 'after' | 'places' | 'way' | 'road' | 'channels' | null, wheel: boolean, other: Beside, minutes: number | null, rough: boolean,
 *   gap: number | null, leave: number | null, behind: boolean, by: string, free: number[] }} Fit
 *   `why` — what stands against it, the heaviest first: `late`, `thin` — the road into it; `after` — the road out of it, to the next one; `places` — they
 *   are to be elsewhere at that minute; `way` — this one falls on a road they are on then; `road` — the road of this one falls on another matter
 *   (`wheel` — of either: a talk while they drive); `channels` — both ask for the same attention. `other` — the matter it is about; `minutes` — that
 *   road; `gap` — the minutes there are for it, so the two stand side by side and anybody checks them; `leave` — when to set
 *   off to be there in time, `behind` — that minute is over; `free` — the nearest starts that fit, unix seconds */

const ORDER = ['places', 'late', 'after', 'way', 'road', 'channels', 'thin']

/**
 * One matter against its day. Pure over the engine's answer.
 * @param {Record<string, any>[]} rows the day without this matter, each with its `point` @param {{ from: number, to: number, point: { lat: number, lon: number } | null, what: string | null, wait?: number | null }} one
 * @param {{ from: number, now: number, zone: string, home: { lat: number, lon: number } | null, road: { by: string, spare: number, count: string } }} q
 * @param {{ day?: typeof countDay }} [io] @returns {Promise<Fit | { ok: false, away: 'none' | 'silent' }>}
 */
export async function fitIn(rows, one, q, { day = countDay } = {}) {
  const part = partOf(rows, q.now).slice(0, MOST - 1)
  const me = String(part.length)
  const today = q.now >= q.from && q.now < q.from + 86_400
  const a = await day({ ...frameOf(q), ...(today ? { now: iso(q.now) } : {}), awake: AWAKE, ask: me, matters: [...part.flatMap((m, i) => shapesOf(m, i)).slice(0, MOST - 1),
    // one hour is asked about, and most of a matter with a queue is the queue: it is asked about as waiting, whole
    ...shapesOf({ ...one, wait: null, what: one.wait ? 'wait' : one.what }, me)] })
  if (!a.ok || !a.asked || !Array.isArray(a.thread)) return { ok: false, away: a.away === 'none' ? 'none' : 'silent' }
  const of = (id) => { const m = id === null || id === undefined ? null : part[numberOf(id)] ?? null; return m ? { title: m.title, from: m.from, to: m.to, place: m.place?.name ?? null } : null }
  const trips = a.thread.filter((x) => x.kind === 'trip')
  const into = trips.find((t) => t.between?.[1] === me) ?? null
  const same = (road, ends) => Array.isArray(road) && road[0] === ends[0] && road[1] === ends[1]
  /** The engine's verdict on two of the day — an id or a road each — where it says they do not go together. */
  const apart = (x, y) => (a.pairs ?? []).find((p) => p.verdict === 'apart' && [[p.a, p.b], [p.b, p.a]].some(([l, r]) => l === x && (typeof y === 'function' ? y(r) : r === y))) ?? null
  const seen = (a.asked.against ?? []).map((x) => {
    const trip = Array.isArray(x.trip) ? trips.find((t) => same(t.between, x.trip)) ?? null : null
    if (x.why === 'places') return { why: 'places', other: of(x.id), trip: null }
    if (x.why === 'channels' && trip) return { why: 'way', wheel: apart(me, (r) => same(r?.trip, trip.between))?.rule === 'wheel', other: null, trip }
    if (x.why === 'channels') {
      // it is this matter itself they do not go with — or the road to it, or the one after it
      const over = apart(me, x.id) ? null : apart(x.id, (r) => Array.isArray(r?.trip) && r.trip.includes(me))
      return { why: over ? 'road' : 'channels', wheel: over?.rule === 'wheel', other: of(x.id), trip: over ? trips.find((t) => same(t.between, (over.a?.trip ?? over.b.trip))) ?? null : null }
    }
    if (!trip) return null
    const mine = trip.between[1] === me
    return { why: mine ? (trip.state === 'thin' ? 'thin' : 'late') : 'after', other: of(trip.between[mine ? 0 : 1]), trip }
  }).filter((x) => x !== null).sort((x, y) => ORDER.indexOf(x.why) - ORDER.indexOf(y.why))
  const top = a.asked.fits === false ? seen[0] ?? null : null
  /** What there is for that road: between the two matters, or from now to the first one of today. */
  const gapOf = ({ why, other }) => {
    const span = why === 'after' ? (other ? [one.to, other.from] : null) : why === 'late' || why === 'thin' ? [other ? other.to : today ? q.now : null, one.from] : null
    return span && span[0] !== null ? Math.max(0, Math.floor((span[1] - span[0]) / 60)) : null
  }
  const trip = top ? top.trip : into
  const leave = unix(a.asked.leaveBy ?? into?.leaveBy)
  return {
    ok: true, fits: !top, why: top?.why ?? null, wheel: Boolean(top?.wheel), other: top ? top.other : into ? of(into.between[0]) : null, minutes: trip?.minutes ?? null,
    rough: Boolean(trip) && trip.source !== 'map' && trip.source !== 'sent', gap: top ? gapOf(top) : null,
    leave, behind: leave !== null && leave < q.now, by: q.road.by,
    free: (a.asked.free ?? []).map((f) => unix(f.from)).filter((t) => t !== null),
  }
}

/** The midnights of the day a moment falls on, by this computer's clock — the calendar's own. */
export function dayAround(at) {
  const d = new Date(at * 1000)
  return { from: Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 1000), to: Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime() / 1000) }
}

/**
 * The same over this element's own data: the day of `at` read from the calendar and the tables. null — nothing to ask: no point on the map and no kind.
 * @param {(text: string, params?: unknown[]) => Promise<Record<string, any>[]>} sql @param {string} dir — the element's folder (its calendar)
 * @param {{ at: number, minutes: number, place?: { lat?: number, lon?: number } | null, what?: string | null, wait?: number | null, except?: (string | null | undefined)[], person?: { who: string | null, alone: boolean }, zone?: string | null, now?: number }} m
 *   `except` — the entries that give way to this one
 * @param {{ day?: typeof countDay }} [io]
 */
export async function fitFor(sql, dir, { at, minutes, place = null, what = null, wait = null, except = [], person = ALONE, zone = null, now = Math.floor(Date.now() / 1000) }, io = {}) {
  const point = pointOf(place?.lat, place?.lon)
  if (!point && !what) return null
  const { rows, q } = await dayHeld(sql, dir, { at, person, zone, now })
  return fitIn(rows.filter((m) => !except.includes(m.entry)), { from: at, to: at + minutes * 60, point, what, wait }, q, io)
}

/** The day of a moment out of this element's own data, as every question of it needs it: `rows` with their points, `timeless` — of that day with no hour, `q` — the
 *  frame: where the day begins, how the person goes, their home. @param {(text: string, params?: unknown[]) => Promise<Record<string, any>[]>} sql @param {string} dir
 *  @param {{ at: number, person?: { who: string | null, alone: boolean }, zone?: string | null, now?: number }} d */
export async function dayHeld(sql, dir, { at, person = ALONE, zone = null, now = Math.floor(Date.now() / 1000) }) {
  const span = dayAround(at)
  const [{ matters, timeless }, places, road] = await Promise.all([dayOf(sql, readSchedule(dir), { ...span, now, person }), listMyPlaces(sql, person), roadKept(sql, person)])
  const placed = (m) => ({ ...m, point: pointOf(m.place?.lat, m.place?.lon) })
  return { rows: matters.map(placed), timeless: timeless.map(placed), q: { from: span.from, now, zone: zone ?? zoneNow(), home: places.find((p) => p.mine && p.kind === 'home') ?? null, road } }
}
