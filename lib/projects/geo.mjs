// THE GEOMETRY OF PLACES, PURE — one source for the server and the Mini App's browser (node step 918): a point, the distance between two
// points, the four circles of the reminders by place and a distance in the person's units. No node module here, so a browser island
// imports it as it is; `places.mjs` and `near.mjs` re-export it for the server.

/** A point of the world or null: latitude −90…90, longitude −180…180, both finite. */
export function pointOf(lat, lon) {
  if (lat === null || lon === null || lat === undefined || lon === undefined || lat === '' || lon === '') return null
  const a = Number(lat)
  const o = Number(lon)
  if (!Number.isFinite(a) || !Number.isFinite(o) || a < -90 || a > 90 || o < -180 || o > 180) return null
  return { lat: a, lon: o }
}

/** The distance between two points in metres (haversine, the Earth's mean radius). */
export function distanceM(a, b) {
  const R = 6371008.8
  const rad = (d) => (d * Math.PI) / 180
  const dLat = rad(b.lat - a.lat)
  const dLon = rad(b.lon - a.lon)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2
  return Math.round(2 * R * Math.asin(Math.min(1, Math.sqrt(h))))
}

/** The four circles of the reminders by place, in metres: small · medium · large · huge (Roma, Telegram 4103). */
export const RADII = [150, 1000, 5000, 10000]

const UNITS = { ru: ['м', 'км'], uk: ['м', 'км'], be: ['м', 'км'] }
/** A distance in words in the person's language: «150 м», «1 км», «2.5 km». */
export function far(m, lang = 'en') {
  const [mm, km] = UNITS[lang] ?? ['m', 'km']
  if (m < 1000) return `${Math.round(m)} ${mm}`
  const k = m / 1000
  // the language's own decimal mark: «2,1 км», «2.1 km»
  return `${new Intl.NumberFormat(lang, { maximumFractionDigits: k >= 10 ? 0 : 1 }).format(k >= 10 ? Math.round(k) : k)} ${km}`
}

/** Core step 993-9 (Roma, Telegram 3452: «показать те которые находятся более-менее рядом и раньше были сохранены противном случае мы
 *  будем плодить дубликаты»): how far a saved place still counts as «рядом» for the place question. */
export const NEAR_SAVED_M = 2000
/** Roma 3458: «если пользователь продолжает прокручивать дистанция увеличивается например дистанция до 10 км но не более»; further — the
 *  search over the person's own places. */
export const FAR_SAVED_M = 10000

/** The person's saved places whose name holds every word of the query (any distance — Roma 3458: «уехал от мамы … когда я уже на
 *  самолёте в другой стране»), nearest first when there is a point. Pure. @template {{ name: string, lat: number, lon: number }} P
 *  @param {P[]} places @param {string} query @param {{ lat: number, lon: number } | null} point */
export function findSaved(places, query, point = null) {
  const words = String(query ?? '').toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) return []
  const hit = places.filter((p) => { const n = String(p.name).toLowerCase(); return words.every((w) => n.includes(w)) })
  const withM = hit.map((p) => ({ ...p, m: point ? distanceM(point, p) : null }))
  return point ? withM.sort((a, b) => a.m - b.m) : withM.sort((a, b) => String(a.name).localeCompare(String(b.name)))
}

/** The person's saved places within `radius` of a point, nearest first, at most `max`, each with its distance `m`. Pure.
 *  @template {{ lat: number, lon: number }} P @param {P[]} places @param {{ lat: number, lon: number } | null} point */
export function nearSaved(places, point, radius = NEAR_SAVED_M, max = 5) {
  if (!point) return []
  return places
    .map((p) => ({ ...p, m: distanceM(point, p) }))
    .filter((p) => p.m <= radius)
    .sort((a, b) => a.m - b.m)
    .slice(0, max)
}
