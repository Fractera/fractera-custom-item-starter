// THE MAPS' ONE ROAD TO THE ENGINE (core step 996, the cabin's part 1; Roma, 2026-12-22, Telegram 3675: «все настройки должны приходить через
// личный штаб … именно Личный Штаб определит какие он должен загрузить карты»; 3722: «Личный Штаб не должен отставать»). The street maps live
// in the node's engine of time and place (Geochron): it keeps the files and answers with data; every screen, word and choice is here.
// The engine is found by WHAT IT GIVES (`provides: areas`), never by an id: on one node it is born with one name, on the next with another.
//   askAreas   — one call of its door `areas`: find · order · state · release → its own answer, or `{ ok: false, reason, away }`;
//   findPlaces — its door `place` (996-2): words, a map link or a tap → up to five points with their addresses, or the one reason why none;
//   findRoad   — its door `road` (996-4): from · to, or a day's points in their order, by car, on foot or by bicycle → metres, minutes, the line;
//   countDay   — its door `day` (1006-6): a day's stops with their hours → the roads between them, when to leave, what does not fit;
//   askPicture — a piece of the picture of a loaded area (style, tile, letters, signs), as it came.
// A place and a road leave this element as bare points: whose they are, what they are called and why — never said to the engine.
// 🔒 The phone never reaches the engine: it asks this element's doors, behind the Mini App's lock, and this element's own key goes further.
import { neighbourFetch } from '../neighbour.mjs'

export const ENGINE = 'provides:areas'
// the engine sleeps until it is called (its first answer takes seconds), and a size is asked over the internet
const MS = { find: 40_000, order: 40_000, release: 20_000, state: 20_000 }

/** Why the engine did not answer: `none` — this node has no such element (or its core is older and cannot name one); `silent` — it is here and
 *  does not answer: off, or still building. */
export const awayOf = (message) => (/no element|gave no key|address of the core|no key of this element/i.test(String(message)) ? 'none' : 'silent')

/** One question to a door of the engine: its own answer, or why it did not come.
 *  @returns {Promise<Record<string, any>>} */
async function ask(door, body, ms, { env = process.env, fetchNeighbour = neighbourFetch } = {}) {
  try {
    const r = await fetchNeighbour(ENGINE, door, { method: 'POST', body: JSON.stringify(body), signal: AbortSignal.timeout(ms) }, { env })
    const b = await r.json().catch(() => null)
    if (b && typeof b === 'object' && 'ok' in b) return b
    return { ok: false, reason: 'away', away: 'silent', detail: `HTTP ${r.status}` }
  } catch (e) {
    const detail = String(e?.message ?? e).slice(0, 200)
    return { ok: false, reason: 'away', away: awayOf(detail), detail }
  }
}

/**
 * @typedef {{ env?: Record<string, string | undefined>, fetchNeighbour?: typeof neighbourFetch }} Io
 * @param {'find' | 'order' | 'state' | 'release'} action
 * @param {Record<string, unknown>} [input]
 * @param {Io} [io]
 */
export const askAreas = (action, input = {}, io = {}) => ask('/api/areas', { action, ...input }, MS[action] ?? 20_000, io)
/** @param {{ text?: string, link?: string, point?: { lat: number, lon: number }, near?: { lat: number, lon: number } | null, lang?: string }} input @param {Io} [io] */
export const findPlaces = (input, io = {}) => ask('/api/place', input, 20_000, io)
/** @param {{ from?: { lat: number, lon: number }, to?: { lat: number, lon: number }, by: 'car' | 'foot' | 'bicycle' }} input @param {Io} [io] */
export const findRoad = (input, io = {}) => ask('/api/road', input, 20_000, io)

/** @param {{ points: { lat: number, lon: number }[], by: 'car' | 'foot' | 'bicycle' }} input up to 25 of them, in their order @param {Io} [io] */
export const findRoads = (input, io = {}) => ask('/api/road', input, 20_000, io)
/** @param {Record<string, unknown>} input the day as `lib/day/ways.mjs` gives it: points, hours, how the person goes @param {Io} [io] */
export const countDay = (input, io = {}) => ask('/api/day', input, 20_000, io)

/** What of a piece's head goes on to the phone. The engine's tiles come packed; `fetch` unpacks them, so the packing's own name stays here. */
const PASS = ['content-type', 'cache-control', 'content-range', 'accept-ranges', 'etag']
const PIECE = /^(style\.json|(tiles|fonts|signs|file)\/[\p{L}\p{N} ,._@/-]{1,160})$/u

/**
 * A piece of the picture: `path` — `style.json`, `tiles/<z>/<x>/<y>`, `fonts/…`, `signs/…`, `file/…`.
 * @param {string} path @param {{ search?: string, range?: string | null }} [q]
 * @param {{ env?: Record<string, string | undefined>, fetchNeighbour?: typeof neighbourFetch }} [io]
 * @returns {Promise<{ status: number, headers: Record<string, string>, body: ArrayBuffer | null }>}
 */
export async function askPicture(path, { search = '', range = null } = {}, { env = process.env, fetchNeighbour = neighbourFetch } = {}) {
  const none = (status) => ({ status, headers: { 'cache-control': 'no-store' }, body: null })
  if (!PIECE.test(path) || path.includes('..')) return none(404)
  try {
    const at = `/api/picture/${path.split('/').map(encodeURIComponent).join('/')}${search}`
    const r = await fetchNeighbour(ENGINE, at, { headers: range ? { range } : {}, signal: AbortSignal.timeout(20_000) }, { env })
    const headers = {}
    for (const h of PASS) { const v = r.headers.get(h); if (v) headers[h] = v }
    return { status: r.status, headers, body: await r.arrayBuffer() }
  } catch { return none(503) }
}
