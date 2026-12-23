// DOES IT FIT — ASKED BEFORE A TIME IS SET (core step 1009; Roma, 2026-12-23, Telegram 4067, 4069: «могу ли я быть уверенным что при планировании ты
// в полной мере используешь взаимодействия с Геохрон?»). A matter about to stand at a minute is laid into its day and the node's engine of time and
// place answers: can the person be there, what stands against it, when to leave, the nearest times that fit. The question is asked by the command and
// by the door that set a time, never left to a model's memory. 🔒 The person's time is theirs: it is set as they said, and the answer is told beside it.
// What leaves this element: points, hours, kinds of activity (`kinds.mjs`) and how the person goes — never a title, a place's name or an id.
import { readSchedule } from '../cron/pen.mjs'
import { countDay } from '../maps/engine.mjs'
import { roadKept } from '../maps/road.mjs'
import { ALONE, listMyPlaces } from '../projects/my-places.mjs'
import { pointOf } from '../projects/geo.mjs'
import { dayOf } from './day.mjs'
import { routeOf } from './shown.mjs'
import { frameOf, iso, unix, zoneOf } from './ways.mjs'

/** The hours of a day the person is up: nothing is offered outside them. */
export const AWAKE = { from: '08:00', to: '22:00' }
const MOST = 100

/** The rows of a day the engine is asked about: where it leads, and the person's own things of a known kind with no place. */
const partOf = (rows, now) => {
  const route = routeOf(rows, now)
  return [...route, ...rows.filter((m) => !m.itself && !m.movedTo && !m.done && !m.point && m.what)].slice(0, MOST - 1)
}
const shapeOf = (m, i) => ({ id: String(i), ...(m.point ? { place: m.point } : {}), ...(m.what ? { what: m.what } : {}), from: iso(m.from), to: iso(m.to) })

/** @typedef {{ title: string, from: number, to: number, place: string | null } | null} Beside null — home */
/** @typedef {{ ok: true, fits: boolean, why: 'late' | 'thin' | 'after' | 'places' | 'wheel' | 'channels' | null, other: Beside, minutes: number | null, rough: boolean,
 *   short: number, spare: number | null, leave: number | null, by: string, free: number[] }} Fit
 *   `why` — what stands against it, the heaviest first: `late`, `thin` — the road into it; `after` — the road out of it, to the next one; `places` — they
 *   are to be elsewhere at that minute; `wheel` — a talk while they drive; `channels` — both ask for the same attention. `other` — the matter it is
 *   about; `minutes` — that road; `free` — the nearest starts that fit, unix seconds */

const ORDER = ['places', 'late', 'after', 'wheel', 'channels', 'thin']

/**
 * One matter against its day. Pure over the engine's answer.
 * @param {Record<string, any>[]} rows the day without this matter, each with its `point` @param {{ from: number, to: number, point: { lat: number, lon: number } | null, what: string | null }} one
 * @param {{ from: number, now: number, zone: string, home: { lat: number, lon: number } | null, road: { by: string, spare: number, count: string } }} q
 * @param {{ day?: typeof countDay }} [io] @returns {Promise<Fit | { ok: false, away: 'none' | 'silent' }>}
 */
export async function fitIn(rows, one, q, { day = countDay } = {}) {
  const part = partOf(rows, q.now)
  const me = String(part.length)
  const today = q.now >= q.from && q.now < q.from + 86_400
  const a = await day({ ...frameOf(q), ...(today ? { now: iso(q.now) } : {}), awake: AWAKE, ask: me, matters: [...part, one].map(shapeOf) })
  if (!a.ok || !a.asked || !Array.isArray(a.thread)) return { ok: false, away: a.away === 'none' ? 'none' : 'silent' }
  const of = (id) => { const m = id === null || id === undefined ? null : part[Number(id)] ?? null; return m ? { title: m.title, from: m.from, to: m.to, place: m.place?.name ?? null } : null }
  const trips = a.thread.filter((x) => x.kind === 'trip')
  const into = trips.find((t) => t.between?.[1] === me) ?? null
  const seen = (a.asked.against ?? []).map((x) => {
    const trip = Array.isArray(x.trip) ? trips.find((t) => t.between[0] === x.trip[0] && t.between[1] === x.trip[1]) ?? null : null
    if (x.why === 'places') return { why: 'places', other: of(x.id), trip: null, short: 0 }
    if (x.why === 'channels') return { why: trip && x.rule ? 'wheel' : 'channels', other: x.id === undefined ? null : of(x.id), trip, short: 0 }
    if (!trip) return null
    const mine = trip.between[1] === me
    return { why: mine ? (trip.state === 'thin' ? 'thin' : 'late') : 'after', other: of(trip.between[mine ? 0 : 1]), trip, short: x.short ?? trip.short ?? 0 }
  }).filter((x) => x !== null).sort((x, y) => ORDER.indexOf(x.why) - ORDER.indexOf(y.why))
  const top = a.asked.fits ? null : seen[0] ?? null
  const trip = top ? top.trip : into
  return {
    ok: true, fits: !top, why: top?.why ?? null, other: top ? top.other : into ? of(into.between[0]) : null, minutes: trip?.minutes ?? null,
    rough: Boolean(trip) && trip.source !== 'map' && trip.source !== 'sent', short: top?.short ?? 0, spare: Number.isFinite(trip?.spare) ? trip.spare : null,
    leave: unix(a.asked.leaveBy ?? into?.leaveBy), by: q.road.by,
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
 * @param {{ at: number, minutes: number, place?: { lat?: number, lon?: number } | null, what?: string | null, except?: (string | null | undefined)[], person?: { who: string | null, alone: boolean }, zone?: string | null, now?: number }} m
 *   `except` — the entries that give way to this one
 * @param {{ day?: typeof countDay }} [io]
 */
export async function fitFor(sql, dir, { at, minutes, place = null, what = null, except = [], person = ALONE, zone = null, now = Math.floor(Date.now() / 1000) }, io = {}) {
  const point = pointOf(place?.lat, place?.lon)
  if (!point && !what) return null
  const span = dayAround(at)
  const [{ matters }, places, road] = await Promise.all([dayOf(sql, readSchedule(dir), { ...span, now, person }), listMyPlaces(sql, person), roadKept(sql, person)])
  const rows = matters.filter((m) => !except.includes(m.entry)).map((m) => ({ ...m, point: pointOf(m.place?.lat, m.place?.lon) }))
  const home = places.find((p) => p.mine && p.kind === 'home') ?? null
  return fitIn(rows, { from: at, to: at + minutes * 60, point, what }, { from: span.from, now, zone: zoneOf(zone), home, road }, io)
}
