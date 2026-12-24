// WHAT STANDS ON THE BUTTONS (core step 1011-6; Roma, 2026-12-24, Telegram 4105: «ты в какой-то конкретный магазин хочешь сходить или пока не определился»; 4110: «оказаться в магазине в какое-то конкретное время
// или платформа должна спланировать подходящее»). «Where» — the person's own places and what the node's map finds near, «when» — the hours of the day that really fit. 🔒 Code finds them: a shop
// the head named («Mercadona») stands there only when the map has it near, an hour never comes from a model; whoever is silent — the map, the engine of time — adds nothing, and «not decided yet» always stands there. Outside the hand: a map may take seconds.
import { hourIn } from '../day/fit-words.mjs'
import { fitFor } from '../day/fit.mjs'
import { usualOf } from '../day/kinds.mjs'
import { placesBy } from '../maps/place.mjs'
import { countDay, findPlaces } from '../maps/engine.mjs'
import { hm, ymd } from '../cron/occurs.mjs'
import { distanceM, far, findSaved } from '../projects/geo.mjs'
import { addMyPlace, ALONE, listMyPlaces } from '../projects/my-places.mjs'
import { ASSUMED_MINUTES, placeNamed, placeOfEntry } from '../projects/where.mjs'
import { wordsOf } from './questions.mjs'

const PLACES = 3, HOURS = 2, STEP = 10 * 60
/** Nothing is open for an errand before it. */
const SHOPS = '09:00'
/** The person waits at the screen: a map that sleeps longer adds nothing this time. */
export const PATIENCE = 9000
const inTime = (p, ms = PATIENCE) => { let t; return Promise.race([p.catch(() => null), new Promise((r) => { t = setTimeout(() => r(null), ms) })]).finally(() => clearTimeout(t)) }
const unix = (d) => Math.floor(d.getTime() / 1000)
const momentOf = (day, time) => { const [y, m, d] = day.split('-').map(Number), [h, mi] = time.split(':').map(Number); return unix(new Date(y, m - 1, d, h, mi)) }

/**
 * @typedef {{ sql: import('./hand.mjs').Sql, dir: string, env?: Record<string, string | undefined>, lang?: string, zone?: string, person?: { who: string | null, alone: boolean }, now?: Date,
 *   find?: typeof findPlaces, day?: typeof countDay }} Q
 */
/** What a map calls a shop nobody gave a name to: it tells the person nothing. */
const NAMELESS = /^(?:super ?market|supermercado|супермаркет|магазин|shop|store|tienda|хозяйственный магазин|hardware store|ferreter[ií]a|pharmacy|farmacia|аптека|caf[eé]|кафе|bar|restaurante?|ресторан|bank|banco|банк)$/iu
/** The places an event may be at: theirs that carry the words, then those the head knows by name and the map has near, then the nearest of that kind. @param {Q} q
 *  @param {{ find?: string | null, names?: string[] }} about → [{ name, id? | lat, lon, address?, m }] */
export async function placesFor({ sql, env = process.env, lang = 'en', person = ALONE, find = (x) => findPlaces(x, { env }) }, { find: words = null, names = [] }) {
  if (!words && !names.length) return []
  const mine = await listMyPlaces(sql, person), home = mine.find((p) => p.mine && p.kind === 'home') ?? null, out = []
  for (const p of words ? findSaved(mine, words) : []) out.push({ id: p.id, name: p.name, m: home ? distanceM(home, p) : null })
  // 🔒 with no home there is no «near»: a map would give any shop of the island (Roma, 2026-12-24, Telegram 4233)
  if (!home) return out.slice(0, PLACES)
  const add = (p) => { if (p && !p.guess && !NAMELESS.test(p.name) && !out.some((x) => x.name.toLowerCase() === p.name.toLowerCase())) out.push({ name: p.name, lat: p.lat, lon: p.lon, ...(p.address ? { address: p.address } : {}), m: p.away ?? (home ? distanceM(home, p) : null) }) }
  const look = (text) => inTime(placesBy({ words: text, near: home, lang }, { find }))
  for (const r of out.length < PLACES ? await Promise.all(names.slice(0, PLACES).map(look)) : []) if (r?.found[0] && !r.found[0].kind) add(r.found[0])
  if (words && out.length < PLACES) for (const p of (await look(words))?.found ?? []) add(p)
  return out.slice(0, PLACES)
}

/** Their home, or null. @param {Q} q */
export const homeOf = async ({ sql, person = ALONE }) => (await listMyPlaces(sql, person)).find((p) => p.mine && p.kind === 'home') ?? null

/** They said where they live and no home is kept yet: one sure place of the map becomes it, else nothing does. A home that is there is never moved by words. → { kept, name } or null — there is one already
 *  @param {Q} q @param {string} words */
export async function keepHome(q, words) {
  if (await homeOf(q)) return null
  const { sql, env = process.env, lang = 'en', person = ALONE, find = (x) => findPlaces(x, { env }) } = q
  const list = ((await inTime(placesBy({ words, lang }, { find })))?.found ?? []).filter((p) => !p.guess && !p.kind)
  // the same street of two towns is two places: which one is theirs is not made up
  if (!list.length || (list[1] && distanceM(list[0], list[1]) > 500)) return { kept: false, name: words }
  const [p] = list
  await addMyPlace(sql, { person, name: lang === 'ru' ? 'Дом' : 'Home', lat: p.lat, lon: p.lon, kind: 'home', address: p.address ?? p.name, source: 'map' })
  return { kept: true, name: p.address ? `${p.name}, ${p.address}` : p.name }
}

/** The first hours that fit this event, inside what was said of it, unix seconds. A silent engine — none. @param {Q} q @param {Record<string, any>} ev */
export async function hoursFor({ sql, dir, env = process.env, person = ALONE, zone = null, now = new Date(), day = (x) => countDay(x, { env }) }, ev) {
  const at = unix(now), today = ymd(now), minutes = ev.minutes ?? usualOf(ev.what) ?? ASSUMED_MINUTES, late = ev.not_after ?? '22:00'
  let on = ev.day && ev.day >= today ? ev.day : today
  if (on === today && at + minutes * 60 > momentOf(today, late)) { if (ev.day) return []; on = ymd(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)) }
  const end = momentOf(on, late), first = Math.max(momentOf(on, ev.not_before ?? (ev.what === 'errand' ? SHOPS : '08:00')), on === today ? Math.ceil((at + STEP) / STEP) * STEP : 0)
  const place = placeOfEntry(ev, await listMyPlaces(sql, person)), out = []
  // the engine names the nearest starts that fit; the first of them is asked about once more only when it named none inside the bounds
  for (const from of [first, first + 3600]) {
    if (from + minutes * 60 > end) break
    const fit = await inTime(fitFor(sql, dir, { at: from, minutes, place, what: ev.what ?? null, person, zone, now: at }, { day }))
    if (!fit?.ok) break
    for (const t of [...(fit.fits ? [from] : []), ...fit.free]) if (t >= first && t + minutes * 60 <= end && !out.includes(t)) out.push(t)
    if (out.length >= HOURS) break
  }
  return out.sort((a, b) => a - b).slice(0, HOURS)
}
/** A moment as the calendar writes it. */
export const valueAt = (t) => { const d = new Date(t * 1000); return `at:${ymd(d)} ${hm(d)}` }
const dayWord = (t, now, lang) => { const d = new Date(t * 1000), n = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86_400_000); return n === 0 ? '' : n < 3 ? `${new Intl.RelativeTimeFormat(lang, { numeric: 'auto' }).format(n, 'day')} ` : `${new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short' }).format(d)} ` }

/** The buttons of a question about a place or an hour → { buttons, about } or null — it keeps its own. @param {Q} q @param {Record<string, any>} question @param {Record<string, any> | null} ev its event */
export async function choicesOf(q, question, ev) {
  const w = wordsOf(q.lang), none = [['later', w.undecided], ['words', w.words]]
  if (question.kind === 'where' && ev) {
    const list = await placesFor(q, question.about ?? {}), { home: _was, ...about } = question.about ?? {}
    if (!(await homeOf(q))) return { text: about.find || about.names?.length ? w.noHome(question.text) : question.text, about: { ...about, home: question.text, places: list.map(({ m, ...p }) => p) }, buttons: [...list.map((p, i) => [`place:${i}`, p.name]), ['home', w.atHome], ...none] }
    return { about: { ...about, places: list.map(({ m, ...p }) => p) }, buttons: [...list.map((p, i) => [`place:${i}`, [p.name, p.address?.split(', ')[0], p.m === null ? null : far(p.m, q.lang)].filter(Boolean).join(' · ')]), ...none] }
  }
  if (question.kind === 'when' && ev) {
    const list = await hoursFor(q, ev), now = q.now ?? new Date()
    return { about: question.about, buttons: [...list.map((t) => [valueAt(t), `🕐 ${dayWord(t, now, q.lang ?? 'en')}${hourIn(t, q.zone ?? Intl.DateTimeFormat().resolvedOptions().timeZone)}`]), ...(list.length ? [['any', w.pick]] : []), ...none] }
  }
  return null
}

/** The place these words name: theirs, else the nearest that carries the name, else the words alone. @param {Q} q @param {string} words */
export async function spotOf({ sql, env = process.env, lang = 'en', person = ALONE, find = (x) => findPlaces(x, { env }) }, words) {
  const mine = await listMyPlaces(sql, person), p = placeNamed(mine, words)
  if (!p || p.why !== 'new') return p?.place ?? null
  const r = await inTime(placesBy({ words: p.place.name, near: mine.find((x) => x.mine && x.kind === 'home') ?? null, lang }, { find })), on = r?.found?.[0]
  // with no home a chain's name means any shop of it: the words alone stand, which one is not made up
  return on && !on.guess && !on.kind && (mine.some((x) => x.mine && x.kind === 'home') || r.found.length === 1) ? { name: p.place.name, lat: on.lat, lon: on.lon, ...(on.address ? { address: on.address } : {}) } : p.place
}
