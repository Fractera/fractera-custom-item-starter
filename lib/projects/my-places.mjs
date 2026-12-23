// THE PERSON'S OWN PLACES AND THE QUESTION THAT NAMES THEM (core step 993-9; Roma, 2026-12-21, Telegram 3426, 3440). The secretary heard
// that something happened at a kind of place — «купил уголки» → a hardware store — and asks, never asserts («вы только что сообщили что
// приобрели уголки добавить строительный магазин в число ваших мест?»): the person may have written it from a gas station, so the track's
// point at the moment of writing is never taken for the place. Three answers, each a window of the Mini App:
//   «📍 Да, я ещё здесь» — the phone's own point (Telegram's LocationManager), the name editable;
//   «🗺 Уже уехал»        — a point from the street map: words or a finger (core step 996-2; the engine finds, lib/maps/place.mjs);
//   «Не запоминать»       — declined: the same words are never asked again.
// A saved place joins `tg_my_places` (the person's private data, in this element only) and becomes the event's own place, which beats
// the track (places.mjs `placesOfEvents`).
// WHOSE A PLACE IS (core step 996-2; Roma, 2026-12-22, Telegram 3741, 3743: «Домов может быть два у каждого пользователя верно?»): a place
// is a point with its owner, never tied to a map — a map deleted takes no home with it. Its owner alone sees it, unless they open it to
// everyone of this element (`shared`); a person has as many homes as they have. `person` below — { who, alone }: the Telegram id of who
// looks, and whether this element's bot knows one person at most — then every place here is theirs.
import { dayTouched } from '../day/touched.mjs'
import { randomBytes } from 'node:crypto'
import { messagesOfAsk } from '../chat/store.mjs'
import { pointOf } from './geo.mjs'
import { markEventPlace } from './places.mjs'

const NAME_MAX = 120
const KIND_MAX = 80
const ADDRESS_MAX = 160
const nowUnix = () => Math.floor(Date.now() / 1000)
const newId = () => `${Date.now().toString(36)}${randomBytes(4).toString('hex')}`
const clean = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max)
const keyOf = (v) => clean(v, KIND_MAX).toLowerCase()

export const PLACE_SOURCES = ['here', 'map']
/** What a place is to its person: where the day begins and ends · where they go to work · anything else. */
export const PLACE_KINDS = ['home', 'work', 'other']
export const isAskId = (v) => /^[a-z0-9]{8,40}$/.test(String(v ?? ''))
/** Nobody asked who looks: the scripts and an element of one person. @type {{ who: string | null, alone: boolean }} */
export const ALONE = { who: null, alone: true }

/** Theirs: an element of one person, a place kept before anybody was asked whose it is, or their own. */
const isMine = (owner, person) => person.alone || !owner || String(owner) === String(person.who)
const placeOfRow = (r, person) => ({
  id: r.id, name: r.name, lat: r.lat, lon: r.lon, source: r.source, at: r.at,
  kind: PLACE_KINDS.includes(r.kind) ? r.kind : 'other', shared: Boolean(r.shared), address: r.address ?? null, mine: isMine(r.owner, person),
})
const ROWS = `SELECT p.id, p.name, p.lat, p.lon, p.source, p.at, c.owner, c.kind, c.shared, c.address
  FROM tg_my_places p LEFT JOIN tg_place_cards c ON c.place = p.id`

/** The places this person may see — their own and the ones opened to everyone of this element, newest first.
 *  @param {(text: string, params?: unknown[]) => Promise<Record<string, any>[]>} sql @param {{ who: string | null, alone: boolean }} [person] */
export async function listMyPlaces(sql, person = ALONE) {
  return (await sql(`${ROWS} ORDER BY p.at DESC`, [])).map((r) => placeOfRow(r, person)).filter((p) => p.mine || p.shared)
}

const writeCard = async (sql, place, c) => { dayTouched(); return sql('INSERT OR REPLACE INTO tg_place_cards (place, owner, kind, shared, address, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
  [place, c.owner ? String(c.owner) : null, PLACE_KINDS.includes(c.kind) ? c.kind : 'other', c.shared ? 1 : 0, clean(c.address, ADDRESS_MAX) || null, nowUnix()]) }

/** Places kept before a place had an owner: theirs who was asked about it — the question's own message knows its chat — else the one person
 *  this element has. Written once; nobody can tell — the place stays seen by all, as it was. → how many got their owner */
export async function ownOldPlaces(sql, person) {
  const bare = await sql('SELECT p.id FROM tg_my_places p LEFT JOIN tg_place_cards c ON c.place = p.id WHERE c.place IS NULL', [])
  let n = 0
  for (const { id } of bare) {
    const ask = (await sql('SELECT id FROM tg_place_asks WHERE place = ? ORDER BY done_at LIMIT 1', [id]))[0]
    const chat = ask ? (await messagesOfAsk(sql, ask.id)).map((m) => m.metadata?.tg?.chat).find(Boolean) : null
    const owner = chat ?? (person.alone ? person.who : null)
    if (!owner) continue
    await writeCard(sql, id, { owner })
    n += 1
  }
  return n
}

/** A new place of this person. @param {{ person?: { who: string | null, alone: boolean }, name: string, lat: number, lon: number,
 *  kind?: string, shared?: boolean, address?: string | null, source?: string }} p */
export async function addMyPlace(sql, p) {
  const person = p.person ?? ALONE
  const name = clean(p.name, NAME_MAX)
  const pt = pointOf(p.lat, p.lon)
  if (!name) throw new Error('a place needs its name')
  if (!pt) throw new Error('not a point: latitude −90…90 and longitude −180…180')
  const id = newId()
  await sql('INSERT INTO tg_my_places (id, name, lat, lon, source, at) VALUES (?, ?, ?, ?, ?, ?)', [id, name, pt.lat, pt.lon, PLACE_SOURCES.includes(p.source) ? p.source : 'map', nowUnix()])
  await writeCard(sql, id, { owner: person.who, kind: p.kind, shared: p.shared, address: p.address })
  return getMyPlace(sql, id, person)
}

/** One place, if this person may see it; else null. */
export async function getMyPlace(sql, id, person = ALONE) {
  const r = (await sql(`${ROWS} WHERE p.id = ?`, [String(id ?? '')]))[0]
  const p = r ? placeOfRow(r, person) : null
  return p && (p.mine || p.shared) ? p : null
}
/** A place opened to everyone is looked at by everyone and changed by its owner alone. */
async function ownPlace(sql, id, person) {
  const p = await getMyPlace(sql, id, person)
  if (!p) throw new Error('no such place')
  if (!p.mine) throw new Error('not your place')
  return p
}

/** What this person changed about their place; what they did not bring stays. An event that took the place before keeps its own point.
 *  @param {{ person?: { who: string | null, alone: boolean }, id: string, name?: string, lat?: number, lon?: number, kind?: string, shared?: boolean, address?: string | null }} c */
export async function changeMyPlace(sql, c) {
  const person = c.person ?? ALONE
  const was = await ownPlace(sql, c.id, person)
  const name = c.name === undefined ? was.name : clean(c.name, NAME_MAX)
  const pt = c.lat === undefined && c.lon === undefined ? { lat: was.lat, lon: was.lon } : pointOf(c.lat, c.lon)
  if (!name) throw new Error('a place needs its name')
  if (!pt) throw new Error('not a point: latitude −90…90 and longitude −180…180')
  await sql('UPDATE tg_my_places SET name = ?, lat = ?, lon = ? WHERE id = ?', [name, pt.lat, pt.lon, was.id])
  const owner = (await sql('SELECT owner FROM tg_place_cards WHERE place = ?', [was.id]))[0]?.owner ?? person.who
  await writeCard(sql, was.id, { owner, kind: c.kind ?? was.kind, shared: c.shared ?? was.shared, address: c.address === undefined ? was.address : c.address })
  return getMyPlace(sql, was.id, person)
}

/** The place leaves the list; the events that took it keep their own name and point. */
export async function dropMyPlace(sql, { id, person = ALONE }) {
  const p = await ownPlace(sql, id, person)
  await sql('DELETE FROM tg_my_places WHERE id = ?', [p.id])
  await sql('DELETE FROM tg_place_cards WHERE place = ?', [p.id])
  dayTouched()
  return p
}

/** Ask about a place for the matter's latest event — or null when there is nothing to ask: the person already keeps a place of that
 *  name, said «не запоминать» to the same words, or the question waits already.
 *  @param {{ thread: string, kind: string, person?: { who: string | null, alone: boolean } }} a — `person`: who the question goes to */
export async function askPlace(sql, a) {
  const kind = clean(a.kind, KIND_MAX)
  if (!kind) throw new Error('--place-ask needs the kind of place in words («строительный магазин»)')
  // SQLite's lower() knows only Latin letters: the key is made here, the same way for every language
  const key = keyOf(kind)
  const ev = (await sql('SELECT id FROM tg_thread_events WHERE thread = ? ORDER BY at DESC, rowid DESC LIMIT 1', [a.thread]))[0]
  if (!ev) throw new Error(`no event in the matter ${a.thread}`)
  if ((await listMyPlaces(sql, a.person ?? ALONE)).some((r) => keyOf(r.name) === key)) return null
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
 *  source: 'here' | 'map', address?: string | null, person?: { who: string | null, alone: boolean } }} s */
export async function savePlace(sql, s) {
  const ask = await getAsk(sql, s.ask)
  if (!ask) throw new Error('no such question')
  if (ask.state !== 'asked') return { ...ask, already: true, name: null }
  const source = PLACE_SOURCES.includes(s.source) ? s.source : 'here'
  const p = await addMyPlace(sql, { person: s.person, name: clean(s.name, NAME_MAX) || ask.kind, lat: s.lat, lon: s.lon, source, address: s.address })
  await markEventPlace(sql, { event: ask.event, name: p.name, lat: p.lat, lon: p.lon, source: `my-place-${source}` })
  await sql("UPDATE tg_place_asks SET state = 'saved', place = ?, done_at = ? WHERE id = ?", [p.id, nowUnix(), ask.id])
  return { ...ask, state: 'saved', place: p.id, name: p.name, lat: p.lat, lon: p.lon, already: false }
}

/** One of the person's places already kept (Roma 3452: no duplicates): the event takes it, nothing new is written.
 *  @param {{ ask: string, place: string, person?: { who: string | null, alone: boolean } }} u */
export async function usePlace(sql, u) {
  const ask = await getAsk(sql, u.ask)
  if (!ask) throw new Error('no such question')
  if (ask.state !== 'asked') return { ...ask, already: true, name: null }
  const p = await getMyPlace(sql, u.place, u.person ?? ALONE)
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
