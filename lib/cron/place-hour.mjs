// WHOSE HOUR IS IT: THEIRS OR THE PLACE'S (core step 1036-7; the table of the rules of time, Roma's yes 2026-12-29, Telegram 5939: «5 января в 10:00, встреча в Лондоне» → London's 10:00, on
// every wall with the mark «по Лондону»). An hour that was SAID goes by, in this order: the zone named beside it → the clock of the place where the matter is (its point, offline, or a bare
// name of a city) → the person's own clock. Never the server's. One rule for every road that sets an hour: the command, the planner, a place that is told later. Pure, no file.
// 🔒 It is asked only about an hour somebody said. A press on a screen is a moment, a day with no minute and the check are the code's own: `placeHour` lets them through as they are.
import tzOf from '@photostructure/tz-lookup'
import { pointOf } from '../projects/geo.mjs'
import { cityOf, nameOf, zoneByStem, zoneSaid } from '../zones.mjs'
import { clash, kept, momentAt } from './moment.cjs'

/** The zone of a point, by the map of zones that lies in the package: no service is asked. Counted at the moment of use and kept nowhere, so a place whose point was corrected takes its clock along.
 *  null — no point, or the open sea: nobody lives by its clock. @param {{ lat?: unknown, lon?: unknown } | null | undefined} place @returns {string | null} */
export function zoneAt(place) {
  const p = pointOf(place?.lat, place?.lon)
  if (!p) return null
  let tz
  try { tz = tzOf(p.lat, p.lon) } catch { return null }
  return /^(?:Etc\/|UTC|GMT)/.test(tz) ? null : nameOf(tz)
}
/** Cities of the table whose name a nearer place wears too: Córdoba, La Rioja, San Juan, Mérida and Santiago of Spain are none of these. By the bare name alone code takes none of them. */
const NAMESAKE = /^America\/(?:Argentina\/(?!Buenos_Aires)|Indiana\/(?!Indianapolis)|Kentucky\/Mont|North_Dakota\/|(?:Merida|Santiago|Belem|El_Salvador|Halifax|Dominica)$)|^Australia\/Perth$/
/** The zone of a city by its bare name: «Лондон», «London». A name of a thing («паб «Лондон»») or of two cities is none: null. @param {unknown} name @returns {string | null} */
export const zoneOfCity = (name) => { const tz = zoneSaid(name); return tz && !NAMESAKE.test(tz) ? tz : null }
/** A bare name of a city that lives by another clock than theirs: it is that city, and no shop or pub of this name near their home is looked for. @param {unknown} name @param {string | null} zone — the one they confirmed */
export const cityAbroad = (name, zone, now = Date.now()) => { const tz = zoneOfCity(name); return tz && (!zone || clash(tz, zone, now)) ? tz : null }
/** The zone of the place where something is: by its point, else by a city's own name. @param {Record<string, any> | null | undefined} place @returns {string | null} */
export const zoneOfPlace = (place) => (pointOf(place?.lat, place?.lon) ? zoneAt(place) : zoneOfCity(place?.name))

/** A zone somebody named, by the name it is kept under. Throws with the words the agent reads. @param {unknown} tz */
function named(tz) {
  const known = nameOf(tz)
  if (!known) throw new Error(`--tz «${String(tz).slice(0, 40)}» is no zone — a name as Europe/London`)
  return known
}

/**
 * The clock an hour goes by, when it is not simply theirs. `zone` — the one they confirmed, null while nobody has.
 *   named, once, the same clock as theirs          → null: it is their own hour — unless the place has another clock or an unknown one: «в 10 по моему времени» of a thing in London stays theirs for good
 *   named, repeating                               → kept: «каждый понедельник в 10:00 по Лондону», said IN London, is London's after they fly home
 *   the place's clock is another one within a year → the place's. Irun and Hendaye are one clock, Badajoz and Elvas two
 *   nobody has confirmed their clock               → a named zone alone: an hour at a known place waits too, for «завтра» beside it was counted by the machine's day
 * @param {{ tz?: unknown, of?: unknown, place?: Record<string, any> | null, repeat?: string | null, zone: string | null, lang?: string, now?: number }} q @returns {{ tz: string, of: string } | null}
 */
export function hourBy({ tz = null, of = null, place = null, repeat = 'once', zone, lang = 'en', now = Date.now() }) {
  const by = (z) => ({ tz: z, of: String(of ?? '').replace(/\s+/g, ' ').trim().slice(0, 80) || cityOf(z, lang) }), other = (z) => !zone || clash(z, zone, now)
  const there = place ? zoneOfPlace(place) : null
  if (tz !== null && tz !== undefined && String(tz).trim()) {
    const z = named(tz)
    if (other(z) || (repeat && repeat !== 'once')) return by(z)
    return place && (!there || other(there)) ? by(z) : null
  }
  return zone && there && other(there) ? by(there) : null
}

/** An hour as the command and the planner hold it, with the clock it goes by: a moment, a day with no minute and the code's own hour stay as they are.
 *  @template {Record<string, any>} W @param {W | null} when @param {Parameters<typeof hourBy>[0]} q @returns {W | (W & { tz: string, of: string }) | null} */
export function placeHour(when, q) {
  if (!when || when.at || when.timeless || when.ours || when.of) return when
  const by = hourBy(q)
  return by ? { ...when, ...by } : when
}

/**
 * An hour that was kept by their clock while nobody knew where the place is, and now it is known: the same words read by the clock of the place — what `moveEntry` takes — or null, it stays theirs.
 * Never an entry whose hour was said as a moment, by the clock of a place, or by nobody; never one that would fall behind this minute: no reminder is lost by a point on a map.
 * @param {Record<string, any>} s @param {Record<string, any> | null | undefined} place @param {{ lang?: string, now?: number }} [io] @returns {{ start: string, time: string, tz: string, of: string } | null}
 */
export function settleHour(s, place, { lang = 'en', now = Date.now() } = {}) {
  if (!s || s.at || s.of || !s.tz || s.timeless || Number.isInteger(s.check)) return null
  const { start, time, tz: zone } = kept(s), by = hourBy({ place, repeat: s.repeat, zone, lang, now })
  if (!by || (s.repeat === 'once' && momentAt(start, time, by.tz) <= now)) return null
  return { start, time, ...by }
}

const HOUR = String.raw`(?<![\d:.])(?:[01]?\d|2[0-3])(?:[:.][0-5]\d)?(?:\s*(?:час(?:а|ов)?|ч|утра|дня|вечера|ночи|am|pm|h))?`
const BY_CITY = new RegExp(`${HOUR}\\s+(?:по|by)\\s+([\\p{L}-]+(?:\\s+[\\p{L}-]+){0,2})`, 'giu')
const SHORT = new RegExp(`${HOUR}\\s+(?:по\\s+)?(мск|msk|utc|gmt)(?![\\p{L}\\d+-])`, 'iu')
const OF_CITY = /(?<!\p{L})по\s+([\p{L}-]*(?:ск|цк))ому\s+времени|(?<!\p{L})по\s+времени\s+([\p{L}-]+)/giu
const OWN = new RegExp(`${HOUR}\\s+по\\s+(?:моему|нашему|своему)(?!\\p{L})|(?<!\\p{L})по\\s+(?:моему|нашему|своему)\\s+времени|(?<!\\p{L})(?:my|our)\\s+time(?!\\p{L})`, 'iu')
const EN_TIME = /(?<!\p{L})((?:[\p{L}-]+\s+){1,3})time(?!\p{L})/giu
/**
 * The clock named in their own words beside an hour: «в 20:00 по Нью-Йорку», «в 10 по московскому времени», «10:00 мск», «at 10 London time», «в 10 по моему времени». Read by code where no head
 * reads it. A city the words are only about names no clock: «путеводитель по Лондону к 10». A clock that was named and stands in no table (`unknown`) is never let pass in silence.
 * @param {unknown} text @returns {{ tz: string } | { own: true } | { unknown: string } | null}
 */
export function clockInWords(text) {
  const said = String(text ?? '').replace(/\s+/g, ' ')
  if (OWN.test(said)) return { own: true }
  const [, short] = SHORT.exec(said) ?? []
  if (short) return { tz: /^(?:мск|msk)$/i.test(short) ? 'Europe/Moscow' : 'UTC' }
  for (const [, city] of said.matchAll(BY_CITY)) {
    const words = city.split(' ')
    for (let n = words.length; n > 0; n--) { const name = words.slice(0, n).join(' '), tz = zoneSaid(name); if (tz) return NAMESAKE.test(tz) ? { unknown: `по ${name}` } : { tz } }
  }
  for (const [whole, adjective, city] of said.matchAll(OF_CITY)) {
    const tz = zoneByStem(adjective ?? city, Boolean(adjective))
    return tz && !NAMESAKE.test(tz) ? { tz } : { unknown: whole }
  }
  for (const [, before] of said.matchAll(EN_TIME)) {
    const words = before.trim().split(' ')
    for (let i = 0; i < words.length; i++) { const tz = zoneSaid(words.slice(i).join(' ')); if (tz) return { tz } }
  }
  return null
}
