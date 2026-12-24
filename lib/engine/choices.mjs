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
import { anchorsOf } from './order.mjs'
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
/** Who the matter belongs to, as the places know people — by the base alone, so that the hand may ask it too. */
export async function personIn(sql, matter) {
  const [born] = await sql("SELECT data FROM tg_facts WHERE matter = ? AND kind = 'new' LIMIT 1", [matter]), owners = await sql('SELECT COUNT(DISTINCT owner) AS n FROM tg_place_cards', [])
  let who = null
  try { who = JSON.parse(born?.data ?? '{}').tg ?? null } catch { /* nobody is known */ }
  return { who, alone: !who || Number(owners[0]?.n ?? 0) < 2 }
}
/** The point of their phone, taken when they opened the planner, while it is still true; else null. */
const HERE_S = 30 * 60
export async function hereOf(sql, now = new Date()) {
  const at = unix(now), [f] = await sql("SELECT data, at FROM tg_facts WHERE kind = 'here' ORDER BY at DESC, rowid DESC LIMIT 1", [])
  if (!f || at - f.at > HERE_S) return null
  try { const d = JSON.parse(f.data); return Number.isFinite(d.lat) && Number.isFinite(d.lon) ? { lat: d.lat, lon: d.lon } : null } catch { return null }
}

const DAY_S = 86_400
/** 🔒 WHY THIS SHOP — each reason found by code, with its source: the map · the matters · the person's own words about it. No reason of a kind — it is not said. */
async function whyOf(sql, p, { lang, words: w, nearest, notes }) {
  const why = p.m === null ? [] : [{ from: 'map', text: nearest ? w.nearest[p.by ?? 'home'] : w.away[p.by ?? 'home'], sub: w.mapSub(far(p.m, lang)) }], low = p.name.toLowerCase()
  const been = (await sql("SELECT place, ended_at FROM tg_events WHERE state = 'done' AND place IS NOT NULL ORDER BY ended_at DESC LIMIT 400", [])).filter((e) => { try { return JSON.parse(e.place).name?.toLowerCase() === low } catch { return false } })
  const day = (at) => new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'long' }).format(new Date(at * 1000))
  if (been.length) why.push({ from: 'matters', text: w.been(been.length), sub: w.beenSub(been.length, day(been[0].ended_at)) })
  const note = notes.find((n) => n.text.toLowerCase().includes(low))
  if (note) why.push({ from: 'note', text: `«${note.text.length > 120 ? `${note.text.slice(0, 119)}…` : note.text}»`, sub: w.noteSub(day(note.at)) })
  return why
}
/** The shops near what they chose, each with its reasons: theirs first, then the nearest of the map. @param {Q & { memory?: { text: string, at: number }[] }} q */
export async function shopsFor({ sql, env = process.env, lang = 'en', person = ALONE, find = (x) => findPlaces(x, { env }), now = new Date(), memory = [], matter = null }, { find: words = null, names = [], anchors = [] }) {
  const mine = await listMyPlaces(sql, person), out = [], nearest = new Set(), w = wordsOf(lang)
  const near = (p) => anchors.map((a) => ({ by: a.id, m: distanceM(a, p) })).sort((a, b) => a.m - b.m)[0] ?? { by: null, m: null }
  const add = (p, more = {}) => { if (p && !p.guess && !NAMELESS.test(p.name) && !out.some((x) => x.name.toLowerCase() === p.name.toLowerCase())) out.push({ name: p.name, lat: p.lat, lon: p.lon, address: p.address ?? null, ...near(p), ...more }) }
  for (const p of words ? findSaved(mine, words) : []) add(p, { saved: true })
  if (anchors.length) {
    const look = (text, a) => inTime(placesBy({ words: text, near: a, lang }, { find }))
    const all = await Promise.all(anchors.flatMap((a) => [...names.slice(0, PLACES), ...(words ? [words] : [])].map((t) => look(t, a).then((r) => ({ t, found: r?.found ?? [] })))))
    const list = all.flatMap(({ t, found }) => (names.includes(t) ? found.slice(0, 1).filter((f) => !f.kind) : found))
    // 🔒 they chose several places to look near: the nearest shop of each stands first, never three beside one of them; the rest — by the place they are really nearest to
    for (const a of anchors) { const p = list.map((x) => ({ ...x, by: a.id, m: distanceM(a, x) })).filter((x) => !x.guess && !NAMELESS.test(x.name)).sort((x, y) => x.m - y.m)[0], n = out.length; if (p && n < PLACES) add(p, { by: p.by, m: p.m }); if (out.length > n) nearest.add(out[n]) }
    for (const p of list.map((x) => ({ ...x, ...near(x) })).sort((x, y) => x.m - y.m)) if (out.length < PLACES) add(p)
  }
  const like = out.map((p) => p.name).filter(Boolean)
  const said = like.length ? (await sql(`SELECT text, at FROM tg_thread_events WHERE kind IN ('said', 'decided') AND thread != ? AND at > ? AND (${like.map(() => 'text LIKE ?').join(' OR ')}) ORDER BY at DESC LIMIT 60`, [matter ?? '', unix(now) - 2 * 366 * DAY_S, ...like.map((n) => `%${n.replace(/[%_]/g, '')}%`)])).filter((r) => !/^(?:Где|Where|Когда|When)/.test(r.text)) : []
  for (const p of out) p.why = await whyOf(sql, p, { lang, words: w, nearest: nearest.has(p), notes: [...said, ...memory] })
  return out.slice(0, PLACES + 1)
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
/** No day was said and the thing is needed for a day ahead (food for Saturday's barbecue): one hour of today, of tomorrow and of that very day, each that fits. @param {Q} q @param {Record<string, any>} ev @param {string} until */
async function daysFor(q, ev, until) {
  const now = q.now ?? new Date(), day = (n) => ymd(new Date(now.getFullYear(), now.getMonth(), now.getDate() + n)), days = [...new Set([day(0), day(1), until])].filter((d) => d <= until)
  return (await Promise.all(days.map((d, i) => hoursFor(q, { ...ev, day: d, ...(i && !ev.not_before ? { not_before: '10:00' } : {}) })))).map((l) => l[0]).filter(Boolean).sort((a, b) => a - b)
}
/** A moment as the calendar writes it. */
export const valueAt = (t) => { const d = new Date(t * 1000); return `at:${ymd(d)} ${hm(d)}` }
const dayWord = (t, now, lang, several = false) => { const d = new Date(t * 1000), n = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86_400_000); return n === 0 && !several ? '' : n < 2 ? `${new Intl.RelativeTimeFormat(lang, { numeric: 'auto' }).format(n, 'day')} ` : `${new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short' }).format(d)} ` }

/** The buttons of a question about a place or an hour → { buttons, about } or null — it keeps its own. @param {Q} q @param {Record<string, any>} question @param {Record<string, any> | null} ev its event */
export async function choicesOf(q, question, ev) {
  const w = wordsOf(q.lang), none = [['later', w.undecided], ['words', w.words]]
  // the talk in the planner's own chat (1011-11): what stands on the keys is kept with the question, the screen draws them (`desk.mjs`)
  if (question.kind === 'where' && question.about?.anchors) return { about: { ...question.about, places: question.about.places ?? await shopsFor(q, question.about), picked: question.about.picked ?? [] }, buttons: question.buttons }
  if (question.kind === 'guests') return { about: { ...question.about, people: question.about?.people ?? await q.guests?.(question, ev) ?? [], picked: question.about?.picked ?? [] }, buttons: question.buttons }
  if (question.kind === 'when' && ev) {
    const it = question.about?.minutes ? { ...ev, minutes: question.about.minutes } : ev, until = ev.day ? null : question.about?.until ?? null, list = await (until ? daysFor(q, it, until) : hoursFor(q, it)), now = q.now ?? new Date()
    return { about: question.about, buttons: [...list.map((t) => [valueAt(t), `${until ? '' : '🕐 '}${dayWord(t, now, q.lang ?? 'en', Boolean(until))}${hourIn(t, q.zone ?? Intl.DateTimeFormat().resolvedOptions().timeZone)}`]), ...(list.length ? [['any', w.pick]] : []), ...none] }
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
