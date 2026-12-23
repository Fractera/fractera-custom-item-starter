// WHAT THE SCREEN «ДОРОГА» READS WITHOUT A SERVER (core step 996-4): the answers a person may give and the road shown as their living example.
// Pure — a browser island imports it as it is; the store, the engine and the straight line — road.mjs.
import { distanceM } from '../projects/geo.mjs'

export const ROAD_BY = ['car', 'foot', 'bicycle']
export const ROAD_SPARE = [0, 5, 10, 15, 20, 30]
export const ROAD_COUNT = ['streets', 'line', 'fixed']
export const FIXED_MINUTES = 30
export const ROAD_DEFAULT = Object.freeze({ by: 'car', spare: 10, count: 'streets' })

/** The road the screen shows as its living example: their own home → their own work; no work kept — home → the nearest other place of theirs, not
 *  next door. `null` — there is no home yet. Pure. @template {{ id: string, lat: number, lon: number, kind: string, mine: boolean }} P
 *  @param {P[]} places @returns {{ from: P, to: P | null } | null} */
export function usualTrip(places) {
  const mine = places.filter((p) => p.mine)
  const from = mine.find((p) => p.kind === 'home')
  if (!from) return null
  const far = (p) => distanceM(from, p)
  const work = mine.filter((p) => p.kind === 'work').sort((a, b) => far(a) - far(b))[0]
  const other = mine.filter((p) => p.kind === 'other' && far(p) >= 300).sort((a, b) => far(a) - far(b))[0]
  return { from, to: work ?? other ?? null }
}
