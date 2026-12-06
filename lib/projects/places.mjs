// WHERE EVERY EVENT HAPPENED (node step 917; Roma, Telegram 4026: «все события … всегда должны быть связаны с географической точкой»;
// 4034: «сортировать по отношению к первой записи … или … к последней карточке»). One track «when → where» of this element's person, and
// every event of a matter placed BY ITS TIME — never a coordinate copied into each store:
//   the track (`tg_places`) — points the Mini App sends (Telegram's LocationManager; the official Telegram plugin of the agent drops
//     location messages, measured 2026-12-06 — the Mini App is the only source);
//   an event's own place (`tg_event_places`) — a name the person said («кафе La Tapería», `npm run projects -- … --place`) or a point they
//     marked on that step («Отметить место»);
//   otherwise the nearest point of the track within PLACE_WINDOW_S of the event — «where you were around then».
// The person's data: it stays in this element's database, never in git, never sent anywhere but the person's own map links.
import { randomBytes } from 'node:crypto'

export const PLACE_WINDOW_S = 3 * 3600
export const PLACE_MODES = ['press', 'open']
export const DEFAULT_PLACE_MODE = 'press'
const NAME_MAX = 120

const nowUnix = () => Math.floor(Date.now() / 1000)
const newId = () => `${Date.now().toString(36)}${randomBytes(4).toString('hex')}`
const clean = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max)

/** A point of the world or null: latitude −90…90, longitude −180…180, both finite. */
export function pointOf(lat, lon) {
  const a = Number(lat)
  const o = Number(lon)
  if (lat === null || lon === null || lat === undefined || lon === undefined || lat === '' || lon === '') return null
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

/** One point of the track. @param {{ lat: number, lon: number, accuracy?: number | null, source?: string, at?: number }} p */
export async function addPoint(sql, p) {
  const pt = pointOf(p.lat, p.lon)
  if (!pt) throw new Error('not a point: latitude −90…90 and longitude −180…180')
  const acc = Number(p.accuracy)
  const id = newId()
  await sql('INSERT INTO tg_places (id, at, lat, lon, accuracy, source) VALUES (?, ?, ?, ?, ?, ?)',
    [id, Number.isInteger(p.at) ? p.at : nowUnix(), pt.lat, pt.lon, Number.isFinite(acc) && acc >= 0 ? acc : null, clean(p.source || 'mini-app', 24)])
  return { id, ...pt }
}

/** A step's own place: a name the person said, a point they marked, or both; a second mark replaces the first, and what it does not
 *  bring stays (a point marked on a step keeps the name said for it, a name said keeps the marked point).
 *  @param {{ event: string, name?: string | null, lat?: number | null, lon?: number | null, source?: string }} m */
export async function markEventPlace(sql, m) {
  const row = (await sql('SELECT thread FROM tg_thread_events WHERE id = ?', [m.event]))[0]
  if (!row) throw new Error(`no step ${m.event}`)
  const was = (await sql('SELECT name, lat, lon FROM tg_event_places WHERE event = ?', [m.event]))[0]
  const said = clean(m.name, NAME_MAX) || null
  const marked = pointOf(m.lat, m.lon)
  if (!said && !marked) throw new Error('a place is a name, a point or both')
  const name = said ?? was?.name ?? null
  const pt = marked ?? (was ? pointOf(was.lat, was.lon) : null)
  await sql('INSERT OR REPLACE INTO tg_event_places (event, thread, name, lat, lon, source, at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [m.event, row.thread, name, pt?.lat ?? null, pt?.lon ?? null, clean(m.source || (marked ? 'mark' : 'said'), 24), nowUnix()])
  return { event: m.event, name, ...(pt ?? {}) }
}

/** The track's points around these moments (one query for the span, PLACE_WINDOW_S on each side), oldest first. */
async function pointsAround(sql, moments) {
  if (!moments.length) return []
  const from = Math.min(...moments) - PLACE_WINDOW_S
  const to = Math.max(...moments) + PLACE_WINDOW_S
  return sql('SELECT at, lat, lon, accuracy FROM tg_places WHERE at BETWEEN ? AND ? ORDER BY at', [from, to])
}

/** The nearest point in time within the window, or null. Pure. */
export function nearestInTime(points, at, window = PLACE_WINDOW_S) {
  let best = null
  for (const p of points) {
    const d = Math.abs(p.at - at)
    if (d <= window && (!best || d < Math.abs(best.at - at))) best = p
  }
  return best
}

/** Where each of these events happened: its own place first (a name gets the track's point when it has none), else the track's point
 *  nearest in time; none — no entry. @param {{ id: string, at: number, happened_at?: number | null }[]} events
 *  @returns {Promise<Map<string, { name: string | null, lat: number | null, lon: number | null, source: string }>>} */
export async function placesOfEvents(sql, events) {
  const out = new Map()
  if (!events.length) return out
  const ids = events.map((e) => e.id)
  const own = new Map((await sql(`SELECT event, name, lat, lon, source FROM tg_event_places WHERE event IN (${ids.map(() => '?').join(', ')})`, ids)).map((r) => [r.event, r]))
  const when = (e) => Number(e.happened_at ?? e.at)
  const points = await pointsAround(sql, events.map(when))
  for (const e of events) {
    const mine = own.get(e.id)
    const near = nearestInTime(points, when(e))
    if (mine && mine.lat !== null && mine.lon !== null) out.set(e.id, { name: mine.name ?? null, lat: mine.lat, lon: mine.lon, source: mine.source })
    else if (mine) out.set(e.id, { name: mine.name, lat: near?.lat ?? null, lon: near?.lon ?? null, source: mine.source })
    else if (near) out.set(e.id, { name: null, lat: near.lat, lon: near.lon, source: 'track' })
  }
  return out
}

/** The place of a matter for «Рядом» (Roma 4034): its first or its last event that has a point. */
export function placeOfMatter(events, places, from = 'last') {
  const withPoint = events.filter((e) => { const p = places.get(e.id); return p && p.lat !== null && p.lon !== null })
  const ordered = [...withPoint].sort((a, b) => Number(a.happened_at ?? a.at) - Number(b.happened_at ?? b.at))
  const e = from === 'first' ? ordered[0] : ordered.at(-1)
  return e ? { ...places.get(e.id), event: e.id } : null
}

export async function getSetting(sql, key, fallback = null) {
  return (await sql('SELECT value FROM tg_settings WHERE key = ?', [key]))[0]?.value ?? fallback
}

export async function setSetting(sql, key, value) {
  await sql('INSERT OR REPLACE INTO tg_settings (key, value, at) VALUES (?, ?, ?)', [key, String(value), nowUnix()])
}

/** «Где я был» (Roma's choice under 4043): `press` — a point when the person presses «Рядом» or «Отметить место»; `open` — at every
 *  opening of the Mini App too. */
export async function placeMode(sql) {
  const m = await getSetting(sql, 'places-mode', DEFAULT_PLACE_MODE)
  return PLACE_MODES.includes(m) ? m : DEFAULT_PLACE_MODE
}
