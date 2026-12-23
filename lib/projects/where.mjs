// WHERE A STEP IS AND HOW LONG IT TAKES (core step 1006-1; Roma, 2026-12-23, Telegram 3955: the day in three screens). A step on the clock may
// say its place and its minutes beside its time — kept on its calendar entry (`lib/cron/pen.mjs`: `minutes`, `place`), so a step moved to
// another minute keeps both. A place said in words is looked for among the places the person keeps (`my-places.mjs`), never assumed: an
// unknown one stays words with no point, the matter's next answer asks about it (`waitingPlace`), and once kept the entry takes it.
import { findSaved, pointOf } from './geo.mjs'

/** A step that names no minutes takes so many in the day's picture — always said as assumed. */
export const ASSUMED_MINUTES = 30

const words = (s) => String(s ?? '').replace(/\s+/g, ' ').trim()
const key = (s) => words(s).toLowerCase()
const pointless = (p) => Boolean(p) && !p.id && p.lat === undefined

/** The person's own place these words mean — the same name first, else the one that holds every word — or the words alone.
 *  @param {{ id: string, name: string, lat: number, lon: number }[]} places @param {string | null | undefined} said
 *  → { place, why: 'kept' | 'several' | 'new', like } — `like`: the names of the several; null — nothing said */
export function placeNamed(places, said) {
  const name = words(said).slice(0, 80)
  if (!name) return null
  const same = places.filter((p) => key(p.name) === key(name))
  const hit = same.length ? same : findSaved(places, name)
  if (hit.length === 1) return { place: { id: hit[0].id, name: hit[0].name }, why: 'kept', like: [] }
  return { place: { name }, why: hit.length ? 'several' : 'new', like: hit.slice(0, 5).map((p) => p.name) }
}

/** An entry's place as it is now: the kept one with its point of today, a point of its own, or the words alone; null — it names none. */
export function placeOfEntry(entry, places) {
  const p = entry?.place
  if (!p) return null
  const kept = p.id ? places.find((x) => x.id === p.id) : null
  if (kept) return { id: kept.id, name: kept.name, lat: kept.lat, lon: kept.lon }
  return pointOf(p.lat, p.lon) ? { name: p.name, lat: p.lat, lon: p.lon } : { name: p.name }
}

/** The words of a place this matter's unfired steps name and nobody has on the map yet, or null. @param {(s: object) => boolean} ahead */
export const waitingPlace = (plan, thread, ahead = () => true) =>
  plan.schedules.find((s) => s.thread === thread && s.enabled !== false && pointless(s.place) && ahead(s))?.place.name ?? null

/** The person kept the place they were asked about: this matter's entries that name it in those words take it. → how many */
export function joinPlace(plan, { thread, said, place }) {
  const mine = plan.schedules.filter((s) => s.thread === thread && pointless(s.place) && [key(said), key(place.name)].includes(key(s.place.name)))
  for (const s of mine) s.place = { name: place.name, id: place.id }
  return mine.length
}
