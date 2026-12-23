// THE AREAS THE PERSON CHOSE — the cabin's own list (core step 996, part 1). The engine holds the files and knows which element holds an area; the
// person's choice is this element's data: which areas, in whose name, whether they heard «загружена». So the screen has its rows while the
// engine sleeps, is off or gone — and the row says so. Kept as one value of `tg_settings` (`maps`), the settings table of the Mini App.
//   mapsNow  — the list with the engine's word on each area; asked by the open screen, never by a clock;
//   orderMap / dropMap — the two presses; an order remembers who pressed: «Карта … загружена» goes to that very person;
//   heardReady — the engine's call «ready»: nothing in it is believed, the engine itself is asked; every area is told once.
// 🔒 Never loads by itself: an area appears only by the person's press.
import { ALONE, listMyPlaces } from '../projects/my-places.mjs'
import { getSetting, setSetting } from '../projects/places.mjs'
import { askAreas } from './engine.mjs'

const KEY = 'maps'
const ID = /^[A-Za-z0-9._@-]{1,64}$/
export const isAreaId = (v) => typeof v === 'string' && ID.test(v)
const STATES = ['loading', 'ready', 'failed']
const text = (v, n = 80) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n)
const number = (v) => (Number.isFinite(v) && v >= 0 ? v : null)
const boxOf = (b) => (Array.isArray(b) && b.length === 4 && b.every(Number.isFinite) ? b : null)

/** An area as the screen reads it — the engine's own fields, checked; nothing else goes on to the phone. */
export function areaOf(a) {
  if (!isAreaId(a?.id)) return null
  const size = a.size && typeof a.size === 'object' ? a.size : a
  return {
    id: a.id, name: text(a.name) || a.id, kind: text(a.kind, 24) || null, country: /^[A-Z]{2}$/.test(a.country ?? '') ? a.country : null, box: boxOf(a.box),
    state: STATES.includes(a.state) ? a.state : 'none', percent: Math.min(100, Math.round(number(a.percent) ?? 0)), why: text(a.why, 40) || null,
    bytes: number(size.bytes), date: /^\d{4}-\d{2}-\d{2}/.test(size.date ?? '') ? size.date.slice(0, 10) : null,
  }
}

// the tables are born with the database itself (lib/db; the scripts — their own start): the server's hand takes one statement at a time
async function readList(sql) {
  try { const l = JSON.parse(await getSetting(sql, KEY, '[]')); return Array.isArray(l) ? l.filter((a) => isAreaId(a?.id)) : [] } catch { return [] }
}
const writeList = (sql, list) => setSetting(sql, KEY, JSON.stringify(list))

// ONE CHANGE AT A TIME: the open screen asks every two seconds while a press or the engine's «ready» rewrites the same list (✗ on the bench: a
// stopped area came back as «no file»). A change starts from what is kept at that moment, never from a list read before the engine answered.
// The doors are separate bundles of one process, so the two lines hang on the process itself.
const lines = (globalThis[Symbol.for('fractera.maps.lines')] ??= { list: Promise.resolve(), told: Promise.resolve() })
/** @template T @param {'list' | 'told'} which @param {() => Promise<T>} act @returns {Promise<T>} */
function inTurn(which, act) {
  const r = lines[which].then(act)
  lines[which] = r.catch(() => {})
  return r
}
const change = (sql, how) => inTurn('list', async () => {
  const was = await readList(sql)
  const next = how(was)
  if (JSON.stringify(next) !== JSON.stringify(was)) await writeList(sql, next)
  return next
})
/** What the screen gets of a kept area — never whose press it was. */
const shown = ({ by, told, at, ...a }) => a // eslint-disable-line @typescript-eslint/no-unused-vars

/** A point lies in the area's box. */
export const insideOf = (box, p) => Boolean(box && p && p.lon >= box[0] && p.lon <= box[2] && p.lat >= box[1] && p.lat <= box[3])

/** Where the person was last inside an area — a point of their own phone's track, else one of their own places: the picture of the map looks
 *  there, at streets they know, not at the middle of the island. Their own data for their own screen: never the engine's, and in an element of
 *  two people never the other's (996-2). */
async function eyeOf(sql, box, person) {
  if (!box) return null
  const whose = person.alone ? '' : 'AND who = ?'
  const [p] = await sql(`SELECT lat, lon FROM tg_places WHERE lon BETWEEN ? AND ? AND lat BETWEEN ? AND ? ${whose} ORDER BY at DESC LIMIT 1`,
    [box[0], box[2], box[1], box[3], ...(person.alone ? [] : [String(person.who)])])
  const at = p ?? (await listMyPlaces(sql, person)).find((x) => x.mine && insideOf(box, x))
  return at ? { lat: Number(at.lat), lon: Number(at.lon) } : null
}
/** The ready areas with the person's own point in each. @param {{ who: string | null, alone: boolean }} [person] */
export const withEyes = (sql, areas, person = ALONE) => Promise.all(areas.map(async (a) => (a.state === 'ready' ? { ...a, eye: await eyeOf(sql, a.box, person) } : a)))

/** The list as it is kept, without a word to the engine — the quiet line of «Настройки». */
export const mapsKept = async (sql) => (await readList(sql)).map(shown)

/**
 * The list with the engine's word on each area. An area the engine does not know as ours any more (its data gone, another computer) stays in
 * the list as `gone`: the person chose it, and one press brings it back.
 * @returns {Promise<{ areas: ReturnType<typeof areaOf>[], away: string | null, fresh: Record<string, any>[] }>} fresh — ended since the last look
 */
export async function mapsNow(sql, { ask = askAreas, lang = 'en' } = {}) {
  const kept = await readList(sql)
  if (!kept.length) return { areas: [], away: null, fresh: [] }
  const r = await ask('state', { lang })
  if (!r.ok) return { areas: kept.map(shown), away: r.away ?? 'silent', fresh: [] }
  const live = new Map((r.areas ?? []).filter((a) => a?.yours !== false).map((a) => [a.id, areaOf(a)]))
  const asked = new Set(kept.map((k) => k.id)) // an area pressed while the engine was answering: its word is older than the press
  const next = await change(sql, (list) => list.map((k) => {
    if (!asked.has(k.id)) return k
    const a = live.get(k.id)
    if (!a) return { ...k, state: 'gone', percent: 0 }
    return { ...k, state: a.state, percent: a.percent, why: a.why, bytes: a.bytes ?? k.bytes, date: a.date ?? k.date, box: a.box ?? k.box }
  }))
  return { areas: next.map(shown), away: null, fresh: next.filter((k) => asked.has(k.id) && ['ready', 'failed'].includes(k.state) && k.told !== k.state) }
}

/**
 * «Загрузить»: the engine takes the order (or says why not), then the area enters the list. `by` — the Telegram id of who pressed.
 * @param {(text: string, params?: unknown[]) => Promise<Record<string, any>[]>} sql
 * @param {{ area: any, by?: string | null, lang?: string, now?: number }} press
 * @param {{ ask?: typeof askAreas }} [io]
 */
export async function orderMap(sql, { area, by = null, lang = 'en', now = Date.now() }, { ask = askAreas } = {}) {
  if (!isAreaId(area?.id)) return { ok: false, reason: 'no-area' }
  const r = await ask('order', { area: area.id, lang })
  if (!r.ok) return { ok: false, reason: r.reason ?? 'away', ...(r.away ? { away: r.away } : {}) }
  const a = areaOf({ ...area, ...r.area, name: text(area.name) || r.area?.name, kind: area.kind, country: area.country })
  if (!a) return { ok: false, reason: 'no-area' }
  // already on this computer — a neighbour loaded it: the person sees it at once, there is nothing to write to the chat about
  await change(sql, (list) => [{ ...a, by: by ? String(by) : null, at: now, told: a.state === 'ready' ? 'ready' : null }, ...list.filter((k) => k.id !== a.id)])
  return { ok: true, area: a }
}

/** «Остановить» and «Удалить карту»: the engine lets the area go, then it leaves the list. A silent engine — nothing changes: a row that
 *  vanished here while the file stays there would be a lie. An area the engine does not know is only taken off the list. */
export async function dropMap(sql, id, { ask = askAreas, lang = 'en' } = {}) {
  if (!isAreaId(id)) return { ok: false, reason: 'no-area' }
  const r = await ask('release', { area: id, lang })
  if (!r.ok && r.reason === 'away') return { ok: false, reason: 'away', away: r.away }
  await change(sql, (list) => list.filter((k) => k.id !== id))
  return { ok: true }
}

/** The engine called «ready» (or the open screen saw it): every area that ended and was not told goes to `tell` once — kept as told only when it
 *  reached the person. → the areas told. */
export function heardReady(sql, tell, { ask = askAreas, lang = 'en' } = {}) {
  // the engine's call and the open screen may see the same end in the same second: the second waits and finds it told
  return inTurn('told', async () => {
    const { fresh } = await mapsNow(sql, { ask, lang })
    const told = []
    for (const a of fresh) {
      if (!(await tell(a))) continue
      told.push(a.id)
      await change(sql, (list) => list.map((k) => (k.id === a.id ? { ...k, told: a.state } : k)))
    }
    return told
  })
}
