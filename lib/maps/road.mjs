// HOW A ROAD IS COUNTED FOR THIS PERSON (core step 996-4; Roma, 2026-12-19: how the road is counted is the person's own choice; 2026-12-22, the
// still `8-road.png` agreed). Three answers, kept per person beside the Mini App's other settings — never the engine's, never another person's:
//   by    — how they usually go: car · foot · bicycle;
//   spare — minutes added to every road: getting ready, parking, the lift;
//   count — where the minutes come from: `streets` — along the streets of their own maps; `line` — a straight line, rough, for any place;
//           `fixed` — always exactly half an hour, and nothing is added to it.
// 🔒 A road is never silently rough: no map there, or the engine does not answer — the straight line answers with `why`, and the screen says so.
import { dayTouched } from '../day/touched.mjs'
import { distanceM, pointOf } from '../projects/geo.mjs'
import { getSetting, setSetting } from '../projects/places.mjs'
import { ALONE } from '../projects/my-places.mjs'
import { findRoad } from './engine.mjs'
import { FIXED_MINUTES, ROAD_BY, ROAD_COUNT, ROAD_DEFAULT, ROAD_SPARE } from './road-ends.mjs'

/** Only what the screen can say goes in; anything else stays as it was. Pure. */
const taken = (r, was) => ({
  by: ROAD_BY.includes(r?.by) ? r.by : was.by,
  spare: ROAD_SPARE.includes(r?.spare) ? r.spare : was.spare,
  count: ROAD_COUNT.includes(r?.count) ? r.count : was.count,
})
const keyOf = (person) => `road:${person.who ?? ''}`

/** This person's answers; one they never gave — the usual one. @param {{ who: string | null, alone: boolean }} [person] */
export async function roadKept(sql, person = ALONE) {
  try { return taken(JSON.parse(await getSetting(sql, keyOf(person), '{}')), ROAD_DEFAULT) } catch { return { ...ROAD_DEFAULT } }
}

/** One press of the screen. @param {{ by?: unknown, spare?: unknown, count?: unknown }} patch */
export async function keepRoad(sql, person, patch) {
  const next = taken(patch, await roadKept(sql, person))
  await setSetting(sql, keyOf(person), JSON.stringify(next))
  dayTouched()
  return next
}

// MINUTES BY A STRAIGHT LINE: k · km^p, measured on 2026-12-22 on 262 roads between 18 public places of Tenerife against the engine's own streets
// (half of them within 15 % by car, 8 % on foot and by bicycle; nine of ten within 39, 17 and 26 %). One curve, so a farther place never takes
// fewer minutes; and beyond the measured 80 km nobody drives a straight line faster than 75 km/h.
const CURVE = { car: [3.8, 0.65], foot: [17.9, 0.95], bicycle: [7.6, 0.875] }
export function straightMinutes(metres, by) {
  const km = Math.max(0, metres) / 1000
  const [k, p] = CURVE[by] ?? CURVE.car
  return Math.max(1, Math.round(Math.max(k * km ** p, by === 'car' ? km * 0.8 : 0)))
}

/**
 * One road as this person counts it: `minutes` on the way, `spare` added, `all` — how early to leave; `line` — what the map draws, [longitude,
 * latitude]; `how` — what really counted it; `why` — the streets were asked and could not answer: `no-area` · `away` · `not-found`.
 * @param {{ from: { lat: number, lon: number }, to: { lat: number, lon: number } }} trip
 * @param {{ by: string, spare: number, count: string }} set
 * @param {{ find?: typeof findRoad }} [io]
 * @returns {Promise<{ minutes: number, spare: number, all: number, metres: number | null, line: [number, number][] | null, how: 'streets' | 'line' | 'fixed', why: string | null } | null>}
 */
export async function countRoad(trip, set, { find = findRoad } = {}) {
  const from = pointOf(trip?.from?.lat, trip?.from?.lon)
  const to = pointOf(trip?.to?.lat, trip?.to?.lon)
  if (!from || !to) return null
  const { by, spare, count } = taken(set, ROAD_DEFAULT)
  if (count === 'fixed') return { minutes: FIXED_MINUTES, spare: 0, all: FIXED_MINUTES, metres: null, line: null, how: 'fixed', why: null }
  let why = null
  if (count === 'streets') {
    const r = await find({ from, to, by })
    if (r.ok && Number.isFinite(r.minutes) && Number.isFinite(r.metres)) {
      const minutes = Math.max(1, Math.round(r.minutes))
      return { minutes, spare, all: minutes + spare, metres: Math.round(r.metres), line: lineOf(r.line), how: 'streets', why: null }
    }
    why = r.reason === 'no-area' || r.reason === 'away' ? r.reason : 'not-found'
  }
  const metres = distanceM(from, to)
  const minutes = straightMinutes(metres, by)
  return { minutes, spare, all: minutes + spare, metres, line: [[from.lon, from.lat], [to.lon, to.lat]], how: 'line', why }
}

/** The engine's points, checked: a pair that is not a point of the world is left out; fewer than two — nothing to draw. */
function lineOf(line) {
  const l = (Array.isArray(line) ? line : []).filter((p) => Array.isArray(p) && pointOf(p[1], p[0])).map((p) => [Number(p[0]), Number(p[1])])
  return l.length > 1 ? l : null
}
