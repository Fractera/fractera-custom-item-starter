// THE PERSON'S OWN PLACES AND THE QUESTION THAT NAMES THEM (core step 993-9; Roma, 2026-12-21, Telegram 3426, 3440). The secretary heard
// that something happened at a kind of place — «купил уголки» → a hardware store — and asks, never asserts («вы только что сообщили что
// приобрели уголки добавить строительный магазин в число ваших мест?»): the person may have written it from a gas station, so the track's
// point at the moment of writing is never taken for the place. Three answers, each a window of the Mini App:
//   «📍 Да, я ещё здесь» — the phone's own point (Telegram's LocationManager), the name editable;
//   «🗺 Уже уехал»        — a point from the map: today a STUB, the fixed point below, until Geochron's door «место» (3438: the maps are a
//                           part of Geochron, never a server of their own);
//   «Не запоминать»       — declined: the same words are never asked again.
// A saved place joins `tg_my_places` (the person's private data, in this element only) and becomes the event's own place, which beats
// the track (places.mjs `placesOfEvents`).
import { randomBytes } from 'node:crypto'
import { pointOf } from './geo.mjs'
import { markEventPlace } from './places.mjs'

const NAME_MAX = 120
const KIND_MAX = 80
const nowUnix = () => Math.floor(Date.now() / 1000)
const newId = () => `${Date.now().toString(36)}${randomBytes(4).toString('hex')}`
const clean = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max)
const keyOf = (v) => clean(v, KIND_MAX).toLowerCase()

export const PLACE_SOURCES = ['here', 'map']
export const isAskId = (v) => /^[a-z0-9]{8,40}$/.test(String(v ?? ''))

/** STUB of Geochron's door «место» (Roma 3440: «любой клик на эту карту возвращает одно и ту же координату»): a public shop of Adeje,
 *  its point as OpenStreetMap gives it (measured 2026-12-21). Never the person's own data. */
export function stubPoint() {
  return { lat: 28.1214237, lon: -16.7462106, stub: true }
}

/** Ask about a place for the matter's latest event — or null when there is nothing to ask: the person already keeps a place of that
 *  name, said «не запоминать» to the same words, or the question waits already. @param {{ thread: string, kind: string }} a */
export async function askPlace(sql, a) {
  const kind = clean(a.kind, KIND_MAX)
  if (!kind) throw new Error('--place-ask needs the kind of place in words («строительный магазин»)')
  // SQLite's lower() knows only Latin letters: the key is made here, the same way for every language
  const key = keyOf(kind)
  const ev = (await sql('SELECT id FROM tg_thread_events WHERE thread = ? ORDER BY at DESC, rowid DESC LIMIT 1', [a.thread]))[0]
  if (!ev) throw new Error(`no event in the matter ${a.thread}`)
  if ((await sql('SELECT name FROM tg_my_places', [])).some((r) => keyOf(r.name) === key)) return null
  const was = (await sql("SELECT id, state FROM tg_place_asks WHERE kind_key = ? AND state IN ('declined', 'asked') ORDER BY at DESC LIMIT 1", [key]))[0]
  if (was?.state === 'declined') return null
  if (was?.state === 'asked') return { id: was.id, kind, again: true }
  const id = newId()
  await sql('INSERT INTO tg_place_asks (id, thread, event, kind, kind_key, state, at) VALUES (?, ?, ?, ?, ?, ?, ?)', [id, a.thread, ev.id, kind, key, 'asked', nowUnix()])
  return { id, kind }
}

/** One question with its matter's title, or null. */
export async function getAsk(sql, id) {
  if (!isAskId(id)) return null
  const r = (await sql('SELECT a.*, n.title AS title FROM tg_place_asks a LEFT JOIN tg_nodes n ON n.id = a.thread WHERE a.id = ?', [id]))[0]
  return r ? { id: r.id, thread: r.thread, event: r.event, kind: r.kind, state: r.state, place: r.place ?? null, title: r.title ?? null } : null
}

/** The person kept it: a place of theirs, and the event's own place. @param {{ ask: string, name: string, lat: number, lon: number,
 *  source: 'here' | 'map' }} s */
export async function savePlace(sql, s) {
  const ask = await getAsk(sql, s.ask)
  if (!ask) throw new Error('no such question')
  if (ask.state !== 'asked') return { ...ask, already: true, name: null }
  const name = clean(s.name, NAME_MAX) || ask.kind
  const pt = pointOf(s.lat, s.lon)
  if (!pt) throw new Error('not a point: latitude −90…90 and longitude −180…180')
  const source = PLACE_SOURCES.includes(s.source) ? s.source : 'here'
  const id = newId()
  await sql('INSERT INTO tg_my_places (id, name, lat, lon, source, at) VALUES (?, ?, ?, ?, ?, ?)', [id, name, pt.lat, pt.lon, source, nowUnix()])
  await markEventPlace(sql, { event: ask.event, name, lat: pt.lat, lon: pt.lon, source: `my-place-${source}` })
  await sql("UPDATE tg_place_asks SET state = 'saved', place = ?, done_at = ? WHERE id = ?", [id, nowUnix(), ask.id])
  return { ...ask, state: 'saved', place: id, name, ...pt, already: false }
}

/** One of the person's places already kept (Roma 3452: no duplicates): the event takes it, nothing new is written.
 *  @param {{ ask: string, place: string }} u */
export async function usePlace(sql, u) {
  const ask = await getAsk(sql, u.ask)
  if (!ask) throw new Error('no such question')
  if (ask.state !== 'asked') return { ...ask, already: true, name: null }
  const p = (await sql('SELECT id, name, lat, lon FROM tg_my_places WHERE id = ?', [String(u.place ?? '')]))[0]
  if (!p) throw new Error('no such place')
  await markEventPlace(sql, { event: ask.event, name: p.name, lat: p.lat, lon: p.lon, source: 'my-place' })
  await sql("UPDATE tg_place_asks SET state = 'saved', place = ?, done_at = ? WHERE id = ?", [p.id, nowUnix(), ask.id])
  return { ...ask, state: 'saved', place: p.id, name: p.name, lat: p.lat, lon: p.lon, already: false }
}

/** «Не запоминать»: these words are never asked again. */
export async function declineAsk(sql, id) {
  const ask = await getAsk(sql, id)
  if (!ask) throw new Error('no such question')
  if (ask.state !== 'asked') return { ...ask, already: true, name: null }
  await sql("UPDATE tg_place_asks SET state = 'declined', done_at = ? WHERE id = ?", [nowUnix(), ask.id])
  return { ...ask, state: 'declined', already: false, name: null }
}

// core step 993-15 (Roma, 2026-12-21, Telegram 3524: «текст сообщать кнопки удалять сообщения что-то вроде: окей спасибо что добавили
// мебельную мастерскую … в список ваших точек на карте»): the words the question's own message turns into once it is answered
const DONE_WORDS = {
  ru: { saved: '✅ Добавил «{name}» в ваши места на карте', declined: 'Хорошо, «{kind}» не запоминаю' },
  en: { saved: '✅ Added «{name}» to your places on the map', declined: "All right, I won't save «{kind}»" },
}
/** The outcome of an answered question in words. Pure — the test reads it. @param {{ lang?: string, state: 'saved' | 'declined',
 *  name?: string | null, kind: string }} a */
export function askDoneText(a) {
  const w = DONE_WORDS[a.lang] ?? DONE_WORDS.en
  return a.state === 'saved' ? w.saved.replace('{name}', clean(a.name || a.kind, NAME_MAX)) : w.declined.replace('{kind}', clean(a.kind, KIND_MAX))
}

/** The person's places, newest first. */
export async function listMyPlaces(sql) {
  return sql('SELECT id, name, lat, lon, source, at FROM tg_my_places ORDER BY at DESC', [])
}
