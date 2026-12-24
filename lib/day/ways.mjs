// THE ROADS OF A DAY (core step 1006-6; Roma, 2026-12-23, Telegram 3955 to the picture of «Карта дня»: «Да это то что нужно»): where the person is to
// be, when to leave for it and where they do not make it. The node's engine of time and place counts it — its door `day` the minutes, the time to
// leave and what is missing, its door `road` the lines along the streets; this element asks and draws, and keeps no second count of its own.
// 🔒 What leaves this element: bare points, hours, how the person goes. Never a title, the name of a place, an id of a matter or whose day it is —
// a stop goes out as its number in the day.
import { countDay, findRoads } from '../maps/engine.mjs'
import { FIXED_MINUTES } from '../maps/road-ends.mjs'
import { pointOf } from '../projects/geo.mjs'
import { routeOf } from './shown.mjs'

/** The engine takes a hundred matters of a day and twenty-five points of one road. */
const MOST = 100
const POINTS = 25
/** The person's own way of counting (lib/maps/road.mjs), in the engine's words. */
const ROAD = { streets: 'map', line: 'straight', fixed: FIXED_MINUTES }

export const iso = (at) => new Date(at * 1000).toISOString()
export const unix = (s) => { const t = Date.parse(s ?? ''); return Number.isFinite(t) ? Math.round(t / 1000) : null }
/** A zone this computer knows; anything else — its own. */
export function zoneOf(name) {
  try { return new Intl.DateTimeFormat('en', { timeZone: String(name || '') || undefined }).resolvedOptions().timeZone } catch { return Intl.DateTimeFormat().resolvedOptions().timeZone }
}
/** The date of the day that begins at `from` — by its noon: a day of the changing clocks has one too. */
const dateIn = (zone, from) => new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date((from + 43_200) * 1000))

/** What every question about a day says of it: the date, how the person goes and counts a road, where the day begins and ends; `rest` — between two matters far apart
 *  they go home (the engine's rule: both roads and an hour there at least). ✗ 2026-12-23, the bench: the map kept a person at the airport from noon till five.
 *  @param {{ from: number, zone: string, home: { lat: number, lon: number } | null, road: { by: string, spare: number, count: string } }} q */
export function frameOf({ from, zone, home, road }) {
  const at = home ? { lat: home.lat, lon: home.lon } : null
  return { date: dateIn(zone, from), zone, by: road.by, road: ROAD[road.count] ?? 'map', buffer: road.count === 'fixed' ? 0 : road.spare, ...(at ? { start: at, end: at, rest: true } : {}) }
}

/** The lines of these roads, one for each pair of neighbours; null — the streets gave none. */
async function linesOf(points, by, roads) {
  const legs = []
  for (let i = 0; i + 1 < points.length; i += POINTS - 1) {
    const part = points.slice(i, i + POINTS)
    const r = await roads({ points: part, by })
    for (let k = 0; k + 1 < part.length; k++) {
      const line = (r.ok && r.legs?.[k]?.ok && Array.isArray(r.legs[k].line) ? r.legs[k].line : []).filter((p) => Array.isArray(p) && pointOf(p[1], p[0])).map((p) => [Number(p[0]), Number(p[1])])
      legs.push(line.length > 1 ? line : null)
    }
  }
  return legs
}

/**
 * @typedef {{ from: string | null, to: string | null, minutes: number, leave: number | null, slack: number | null, short: number, state: 'fits' | 'thin' | 'late', rough: boolean, line: [number, number][] | null }} DayTrip
 *   in the order of the day; `from`, `to` — the matters it lies between, null — home (a road home in the middle is followed by the road out again); `leave` — when to set off, unix seconds (null — whenever they like: the way home);
 *   `slack` — minutes left over after the road and the spare ones; `short` — minutes missing; `rough` — by a straight line, no streets there
 * @typedef {{ ok: true, by: string, count: string, spare: number, home: { lat: number, lon: number } | null, stops: string[], trips: DayTrip[], why: string | null }} DayWays
 * @typedef {{ ok: false, away: 'none' | 'silent' }} NoWays
 * The day's rows (`day.mjs`) → its roads. `now` — unix seconds. No stop — no question to the engine.
 * @param {Record<string, any>[]} rows @param {{ from: number, now: number, zone: string, home: { lat: number, lon: number } | null, road: { by: string, spare: number, count: string } }} q
 * @param {{ day?: typeof countDay, roads?: typeof findRoads }} [io] @returns {Promise<DayWays | NoWays>}
 */
export async function waysOf(rows, { from, now, zone, home, road }, { day = countDay, roads = findRoads } = {}) {
  const spare = road.count === 'fixed' ? 0 : road.spare
  const base = { ok: /** @type {true} */ (true), by: road.by, count: road.count, spare, home: home ? { lat: home.lat, lon: home.lon } : null }
  const route = routeOf(rows.map((m) => ({ ...m, point: pointOf(m.place?.lat, m.place?.lon) })), now).slice(0, MOST)
  if (!route.length) return { ...base, stops: [], trips: [], why: null }
  const a = await day({
    ...frameOf({ from, zone, home, road }),
    matters: route.map((m, i) => ({ id: String(i), place: m.point, from: iso(m.from), to: iso(m.to) })),
  })
  if (!a.ok || !Array.isArray(a.thread)) return { ok: false, away: a.away === 'none' ? 'none' : 'silent' }
  const of = (n) => (n === null || n === undefined ? null : route[Number(n)] ?? null)
  const between = a.thread.filter((x) => x.kind === 'trip')
  const streets = road.count === 'streets' && between.some((t) => t.source === 'map')
  const at = (n) => of(n)?.point ?? base.home
  const points = between.length ? [at(between[0].between[0]), ...between.map((t) => at(t.between[1]))] : []
  const lines = streets ? await linesOf(points, road.by, roads) : []
  return {
    ...base, why: between.find((t) => t.refusal)?.refusal.reason ?? null,
    stops: a.thread.filter((x) => x.kind === 'stop').map((x) => of(x.id)?.id).filter(Boolean),
    trips: between.map((t, i) => {
      const rough = t.source !== 'map' && t.source !== 'sent'
      const straight = [at(t.between[0]), at(t.between[1])]
      return {
        from: of(t.between[0])?.id ?? null, to: of(t.between[1])?.id ?? null, minutes: t.minutes, leave: unix(t.leaveBy),
        slack: Number.isFinite(t.spare) ? t.spare - (t.buffer ?? 0) : null, short: t.short ?? 0, state: t.state === 'late' || t.state === 'thin' ? t.state : 'fits',
        rough, line: rough ? (straight.every(Boolean) ? straight.map((p) => [p.lon, p.lat]) : null) : lines[i] ?? null,
      }
    }),
  }
}
