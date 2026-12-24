// WHAT THE PERSON TOLD ABOUT A PLACE (core step 1010; Roma, 2026-12-22, Telegram 3851: «хочу быть точно уверенным что поиск неограничен только картой а будет
// возвращать нормальным максимально человеческие ответы»). They look for «Эйфелева башня», the map of their island has none — and in July they wrote here
// that the child rode a thing just like it, in Santa Cruz. Their own words come back with the day and the place, and the place can be chosen.
// Where it looks: every message they wrote in this element's chats, and the first words of a matter. How — `told-words.mjs`, by the words themselves.
// Measured on 2026-12-24 (the core's logs/1010): 22 of 24 stories by their words and none wrong, 30 ms; by meaning (the node's vectors, MiniLM) single nouns
// gave wrong stories at every threshold — so meaning is not asked here.
// 🔒 What leaves this element: the name of a place out of the message, to the node's engine — never the message. One person never sees another one's words.
import { GENERAL } from '../chat/store.mjs'
import { distanceM, pointOf } from '../projects/geo.mjs'
import { ALONE } from '../projects/my-places.mjs'
import { placeNamed } from '../projects/where.mjs'
import { placesBy } from './place.mjs'
import { hitsOf, namesIn, quoteOf, SHARE, SURE } from './told-words.mjs'

/** @typedef {(text: string, params?: unknown[]) => Promise<Record<string, any>[]>} Sql */
/** @typedef {{ lat: number, lon: number, name: string, address: string | null, away: number | null }} ToldPlace `away` — metres from where they look */
/** @typedef {{ id: string, quote: string, at: number, title: string | null, href: string | null, place: ToldPlace | null }} Told `at` — milliseconds; `title`, `href` — the matter it was said in, null — the common chat */

/** So many of their messages are read back: years of a talk, a few megabytes. */
const LAST = 5000
/** So many stories are shown: the map and the field stay on the screen. */
const SHOWN = 2

const flat = (s) => String(s ?? '').replace(/\s+/g, ' ').trim()

/** Their own words in this element, the newest first; the same words kept twice — in the common chat and in the matter they became — stand once, in the matter. @param {Sql} sql */
async function saidBy(sql, person) {
  const ids = person.alone || !person.who ? [] : [`person:${person.who}`, `person:telegram-${person.who}`]
  const [messages, firsts] = await Promise.all([
    sql(`SELECT m.id, m.chat_id AS chat, m.at, m.text, n.title, n.project FROM chat_messages m LEFT JOIN tg_nodes n ON n.id = m.chat_id
      WHERE m.role = 'user' AND m.text <> '' AND ${ids.length ? 'm.author IN (?, ?)' : "m.author LIKE 'person:%'"} ORDER BY m.at DESC LIMIT ${LAST}`, ids),
    // whose words the events of a matter are nobody wrote down: with several people here they stay unsaid
    person.alone ? sql(`SELECT e.id, e.thread AS chat, e.at * 1000 AS at, e.text, n.title, n.project FROM tg_thread_events e JOIN tg_nodes n ON n.id = e.thread
      WHERE e.kind = 'said' AND e.text <> '' ORDER BY e.at DESC LIMIT ${LAST}`) : [],
  ])
  const seen = new Map()
  for (const r of [...messages, ...firsts]) {
    const key = flat(r.text).toLowerCase(), had = seen.get(key)
    if (!had || (!had.project && r.project)) seen.set(key, { ...r, text: flat(r.text) })
  }
  return [...seen.values()]
}

/** The place a message names: one of their own first, then the first name the map surely knows; a kind of place, a guess and a whole area are not it. */
async function placeIn(text, { near, lang, places, areas }, find) {
  for (const name of namesIn(text)) {
    const own = placeNamed(places, name)
    const kept = own?.why === 'kept' ? places.find((p) => p.id === own.place.id) : null
    const p = kept ?? (await find({ words: name, near, lang })).found.find((f) => !f.guess && !f.kind && !areas.some((a) => a.toLowerCase() === f.name.toLowerCase()))
    if (p) return { lat: p.lat, lon: p.lon, name: p.name, address: p.address ?? null, away: near ? Math.round(distanceM(near, p)) : null }
  }
  return null
}

/**
 * What they told that these words mean, at most two, the ones with a place first.
 * @param {Sql} sql
 * @param {{ words: string, near?: { lat: number, lon: number } | null, lang?: string, person?: { who: string | null, alone: boolean }, places?: { id: string, name: string, lat: number, lon: number, address?: string | null }[], areas?: string[], sure?: boolean }} q
 *   `places` — the ones they may see; `areas` — the names of their maps; `sure` — the map has found it already: a story must hold nearly all the words then
 * @param {{ find?: typeof placesBy }} [io] @returns {Promise<Told[]>}
 */
export async function toldOf(sql, { words, near = null, lang = 'en', person = ALONE, places = [], areas = [], sure = false }, { find = placesBy } = {}) {
  const by = near ? pointOf(near.lat, near.lon) : null
  const hits = hitsOf(words, await saidBy(sql, person), sure ? SURE : SHARE).slice(0, SHOWN * 2)
  const told = await Promise.all(hits.map(async (h) => ({
    id: h.id, quote: quoteOf(h.text, h.hit), at: Number(h.at), title: h.title ?? null,
    href: h.chat !== GENERAL && h.project ? `/${lang}/tg/projects/${h.project}/${h.chat}` : null,
    place: await placeIn(h.text, { near: by, lang, places, areas }, find),
  })))
  return [...told.filter((t) => t.place), ...told.filter((t) => !t.place)].slice(0, SHOWN)
}
