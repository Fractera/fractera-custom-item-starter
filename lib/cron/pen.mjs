// THE CALENDAR'S ONE PEN (core step 699; node step 912-5) — every entry of `data/cron.json` is made and checked here: the agent's
// `npm run calendar` and `npm run projects` (a file's next step and a planned step on the clock). It is SAVED by one hand (core step 1011-2, `lib/engine/hand.mjs`).
// Why a pen and not a hand edit (the owner of the node, 2026-11-08, after an entry «Сделать зарядку» was written by hand with `saidAt`
// at midnight and the core's canvas called its 07:30 of that day «missed» before the entry even existed): `saidAt` is the moment of the
// change, stamped here; the event must be one of this element's catalog (`OWN-SERVICE-PROPS/CRON.json`); the times and repeats are
// checked; the file is written whole through a temporary file, every other entry and key kept. The model names what and when; it never
// edits `data/cron.json` by hand. The server reads the file every minute — a change is live within a minute.
// 🔒 912-5 (Roma 3602: «крон первичным а про активность вторично»): an entry may belong to a file of the Mini App's Projects — `thread`
// (the file's id) and, for a planned step, `step` (the step's id). The file holds the entry's id, the entry holds the time — never a
// second copy of either; such an entry changes only through its file (`npm run projects`), the calendar command refuses it.
// Core step 1006-1: beside its minute an entry may say what the day needs, each optional — `minutes` (how long it takes), `place` (where: a
// place the person keeps `{ name, id }`, its point read from there; a point of its own `{ name, lat, lon }`; words alone `{ name }`),
// `timeless` (a day was named and no minute: the reminder comes at the check's hour, the day shows it without a time) and, core step 1009,
// `what` — the kind of activity (`lib/day/kinds.mjs`), by which the node's engine says what goes together, and `wait` — how many of its minutes they
// only sit in a queue before it begins: another thing may be laid beside those.
// 🔒 Core step 1036-3 — THE HOUR AND ITS ZONE (Roma, 5894: «если пользователь ставит во Владивостоке напоминания завтра в 14:00 речь идёт именно о
// Владивостоке»). An entry keeps the hour as it was said and the zone it was said in; the moment is counted from them (`moment.cjs`, its header has the
// table). In the file — what was said; from `readSchedule` on, `start` and `time` stand on today's wall, and what was said of another one beside them (`said`).
// Four ways to name an hour (`whenOf`): an hour of the person (`start`, `time`: their clock must be confirmed) · a moment (`at`: «через два часа», a press) ·
// an hour of a place (`of` with its `tz`) · the code's own (`ours`: a check at 10:00, a day with no minute): no zone, it goes by the wall of the day it rings.
// An entry is moved only by `moveEntry`: `start` and `time` written by hand would keep the zone of the former place.
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { askedAt } from '../clock-asked.mjs'
import { dataDirOf, zoneHere, zoneNow } from '../clock.mjs'
import { kindOf, kindsLine, usualOf, waitOf } from '../day/kinds.mjs'
import { pointOf } from '../projects/geo.mjs'
import { isDay, kept, MINUTE, momentOf, onWall, wallAt } from './moment.cjs'

export const REPEATS = ['once', 'daily', 'weekdays', 'weekly', 'monthly', 'yearly']
const NODE_ID = /^[a-z0-9]{12,40}$/
/** A letter's id in the node's mail (core step 1015): «Напомнить вечером» of an urgent one. */
const LETTER = /^[A-Za-z0-9_-]{1,64}$/
const PROJECT = /^[a-z0-9][a-z0-9-]{0,60}(\/[a-z0-9][a-z0-9-]{0,60})?$/
const readJson = (f) => { try { return JSON.parse(readFileSync(f, 'utf8')) } catch { return null } }

/** The element's folder: a built server works from its build, so ELEMENT_DIR first (the rule of `due.ts`). */
export const elementDirOf = (fallback = process.cwd()) => process.env.ELEMENT_DIR?.trim() || fallback
export const scheduleFileOf = (dir) => join(dir, 'data', 'cron.json')

/** An entry on today's wall; one that nobody can read (written by a hand) stays as it is. @template T @param {T} s @returns {T} */
export const onToday = (s, zone = zoneNow()) => { try { return onWall(s, zone) } catch { return s } }
const asSaid = (s) => { try { return kept(s) } catch { return s } }

/** The person's schedule on today's wall, or an empty one. */
export function readSchedule(dir) {
  const plan = readJson(scheduleFileOf(dir)) ?? { repeatsPaused: false, schedules: [] }, zone = zoneNow()
  plan.schedules = Array.isArray(plan.schedules) ? plan.schedules.map((s) => onToday(s, zone)) : []
  return plan
}

/** The ids of the events this element can run — its catalog. */
export const catalogOf = (dir) => (readJson(join(dir, 'OWN-SERVICE-PROPS', 'CRON.json'))?.events ?? []).map((e) => e.id)

/** The schedule written whole through a temporary file: every entry as it was said, a moved one by its new hour. */
export function saveSchedule(dir, plan) {
  const file = scheduleFileOf(dir)
  mkdirSync(join(dir, 'data'), { recursive: true })
  const next = `${file}.${process.pid}.tmp` // 1011-2: a name of its own — two processes shared one and 52 writes of 300 fell
  writeFileSync(next, JSON.stringify({ ...plan, schedules: plan.schedules.map(asSaid) }, null, 2) + '\n')
  renameSync(next, file)
}

const RU = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya' }
const slugOf = (name) => [...name.toLowerCase()].map((c) => RU[c] ?? c).join('').normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24) || 'entry'

/** «YYYY-MM-DD HH:MM» on the person's wall → { start, time }, or null. */
export function parseAt(raw) {
  const m = String(raw ?? '').trim().match(/^(\d{4}-\d{2}-\d{2})[ T]([01]\d|2[0-3]):([0-5]\d)$/)
  return m ? { start: m[1], time: `${m[2]}:${m[3]}` } : null
}

/** What the day needs of an entry beside its minute; nothing said — nothing written. */
function dayFields({ minutes, place, timeless, what, wait }) {
  const out = {}
  if (minutes !== null && minutes !== undefined) {
    const n = Number(minutes)
    if (!Number.isInteger(n) || n < 1 || n > 1440) throw new Error('--minutes: how long it takes, a whole number from 1 to 1440')
    out.minutes = n
  }
  if (place) {
    const name = String(place.name ?? '').replace(/\s+/g, ' ').trim().slice(0, 80)
    if (!name) throw new Error('--place: the place in the person\'s words')
    const at = pointOf(place.lat, place.lon)
    out.place = { name, ...(place.id ? { id: String(place.id) } : at ? { lat: at.lat, lon: at.lon } : {}) }
  }
  if (timeless === true) out.timeless = true
  if (what !== null && what !== undefined && what !== '') {
    out.what = kindOf(what)
    if (!out.what) throw new Error(kindsLine())
  }
  if (wait !== null && wait !== undefined) {
    out.wait = waitOf(wait, out.minutes ?? usualOf(out.what))
    if (!out.wait) throw new Error('--wait: how many of its minutes they only sit and wait before it begins — a whole number, fewer than --minutes (the whole of it, the queue too)')
  }
  return out
}

/** The moment of a one-time entry, ms. */
export const ringsAt = (s) => momentOf(s, zoneNow())
/** A one-time entry whose minute is behind (it fired, or the computer slept through it); a repeating entry never is. */
export const passed = (s, now = new Date()) => s.repeat === 'once' && ringsAt(s) <= now.getTime()

/** Nobody has confirmed whose hour it is, or they are asked at this moment whether it is still theirs (`moved`, core step 1036-6): the words the agent acts on. `code` tells this refusal from another (the engine keeps the person's words and waits). */
export class NoClock extends Error {
  code = 'clock'
  constructor(moved = null) { super(`${moved ? `this person lives by the clock of ${moved.was} and was seen in ${moved.tz}: they are asked which of the two is theirs now, so an hour of theirs cannot be kept` : 'the clock of this person is not confirmed, so an hour of theirs cannot be kept'}: npm run clock -- ask --for "<their words>" — once they have answered your own alarm wakes you to set it (a distance needs no clock)`) }
}
/** The zone the person confirmed, while nobody doubts it. Throws NoClock. */
export function personClock() {
  const { tz, from } = zoneHere(), q = askedAt(dataDirOf())
  if (from !== 'person' || q?.kind === 'moved') throw new NoClock(from === 'person' ? q : null)
  return tz
}
/** A moment as an entry keeps it, by its whole minute: the moment itself, and its wall beside it. @param {number} ms */
export const atMoment = (ms) => { const at = ms - (ms % MINUTE), tz = zoneNow(); return { at: new Date(at).toISOString(), ...wallAt(at, tz), tz } }
/** «2h», «90m», «1h30m» → how long, ms, or null; up to three days: a day is named by its date. */
export function distanceOf(raw) {
  const m = String(raw ?? '').trim().match(/^(?:(\d{1,2})h)?\s*(?:(\d{1,4})m)?$/i), ms = m && m[0] ? (Number(m[1] ?? 0) * 60 + Number(m[2] ?? 0)) * MINUTE : 0
  return ms >= MINUTE && ms <= 72 * 60 * MINUTE ? ms : null
}

/** When an entry rings, checked, as it is kept. */
function whenOf(input, repeat) {
  if (input.at !== undefined && input.at !== null) {
    const ms = typeof input.at === 'number' ? input.at : Date.parse(String(input.at))
    if (!Number.isFinite(ms)) throw new Error('the moment is no moment')
    if (repeat !== 'once') throw new Error('a distance is for one time: what repeats has its hour — --time with --repeat')
    return atMoment(ms)
  }
  const time = String(input.time ?? ''), start = String(input.start ?? '')
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new Error('--time HH:MM, 24 hours — or --in 2h, a distance from now')
  if (!isDay(start)) throw new Error('--start YYYY-MM-DD (count «tomorrow», «in a week» from today on the clock of the person)')
  if (input.of || input.tz) {
    const of = String(input.of ?? '').replace(/\s+/g, ' ').trim().slice(0, 80), tz = String(input.tz ?? '').trim()
    if (!of || !tz) throw new Error('an hour of a place takes both: --of "<the place in the person\'s words>" --tz <its zone, as Europe/London>; an hour of the person takes neither')
    try { wallAt(0, tz) } catch { throw new Error(`--tz «${tz.slice(0, 40)}» is no zone — a name as Europe/London`) }
    return { time, start, tz, of }
  }
  return input.ours ? { time, start } : { time, start, tz: personClock() }
}

/** The hour of an entry for another one that takes its place: it rings at the very same moments. */
export function hourAs(s) {
  if (s.repeat === 'once' && !s.of && !s.timeless) return atMoment(ringsAt(s))
  const { start, time, tz, of } = kept(s)
  return { start, time, ...(of ? { tz, of } : { ours: true }), ...(s.timeless ? { timeless: true } : {}) }
}

/** The entry gets another hour. `when` — what `minuteOf` or `parseAt` gives: a moment, an hour of the person, or the code's own (`ours`); with `of` and `tz` (`placeHour`) it is an hour of
 *  that place, and the entry goes by its clock from now on. Without them an entry of a place stays by the clock of the place, and the new hour is one of today's wall. Throws NoClock.
 *  @param {Record<string, any>} s @param {{ start: string, time: string, at?: string, ours?: boolean, of?: string, tz?: string }} when */
export function moveEntry(s, when, now = new Date()) {
  const { start, time, at, tz, of } = whenOf(when, when.at ? 'once' : s.repeat)
  Object.assign(s, { start, time, saidAt: now.toISOString() })
  if (of) {
    for (const key of ['at', 'said']) delete s[key]
    return Object.assign(s, onToday({ ...s, tz, of }))
  }
  if (s.of) return s // `said` still names the clock of its place: `kept` puts the new hour on it
  for (const [key, v] of Object.entries({ at, tz, said: undefined })) if (v) s[key] = v; else delete s[key]
  return s
}

/** A new entry, checked, on today's wall — not yet in the plan; the caller pushes it and saves. Throws with the words the agent reads.
 *  @param {{ schedules: Record<string, any>[] }} plan
 *  @param {Record<string, unknown>} input — event, name, message?, repeat, until?, id?, project?, thread?, step?, and when (`whenOf`): time, start · at · time, start, of, tz · time, start, ours
 *  @param {{ events: string[], now?: Date }} ctx */
export function newEntry(plan, input, { events, now = new Date() }) {
  const event = String(input.event ?? '').trim()
  if (!events.includes(event)) throw new Error(`--event: one of this element's catalog — ${events.join(', ') || 'none (OWN-SERVICE-PROPS/CRON.json)'}`)
  const name = String(input.name ?? '').replace(/\s+/g, ' ').trim().slice(0, 200)
  if (!name) throw new Error('--name "<what it is, in the element\'s default language>"')
  const repeat = String(input.repeat ?? '')
  if (!REPEATS.includes(repeat)) throw new Error(`--repeat: ${REPEATS.join(' · ')}`)
  const { time, start, ...zone } = whenOf(input, repeat)
  const until = input.until == null ? null : String(input.until)
  if (until !== null && (!isDay(until) || until < start)) throw new Error('--until YYYY-MM-DD, not before --start')
  if (passed({ repeat, start, time, ...zone }, now)) throw new Error(`${start} ${time} has already passed ${zone.of ? `in «${zone.of}»` : "on the person's clock"}`)
  const bind = {}
  for (const [key, rule] of [['project', PROJECT], ['thread', NODE_ID], ['step', NODE_ID], ['letter', LETTER]]) {
    const v = String(input[key] ?? '').trim()
    if (!v) continue
    if (!rule.test(v)) throw new Error(`${key} «${v.slice(0, 60)}» is not an id of this element`)
    bind[key] = v
  }
  if (bind.step && !bind.thread) throw new Error('an event\'s entry names its matter too')
  let id = String(input.id ?? '').trim() || `${slugOf(name)}-${start.replace(/-/g, '')}-${time.replace(':', '')}`
  if (!/^[a-z0-9][a-z0-9-]{0,63}$/.test(id)) throw new Error('--id: lower-case letters, digits and «-»')
  for (let i = 2; plan.schedules.some((s) => s.id === id); i++) id = `${id.replace(/-\d+$/, '')}-${i}`
  const message = String(input.message ?? '').trim()
  return onToday({ id, event, name, ...(message ? { message } : {}), saidAt: now.toISOString(), time, repeat, start, ...zone, ...(until ? { until } : {}), ...dayFields(input), enabled: true, ...bind })
}

export const entryOf = (plan, id) => (id ? plan.schedules.find((s) => s.id === id) ?? null : null)

/** Why the calendar command must not touch this entry — it belongs to a file — or null. */
export const boundWhy = (s) => (s?.thread
  ? `the entry «${s.id}» belongs to the matter ${s.thread}${s.step ? ` (its event ${s.step})` : ''} of the Mini App's Projects: change it through npm run projects -- next | mark | state`
  : null)

/** What the day knows of it, in one tail: « · 40 min · at «Hospiten Sur»». */
export const dayLineOf = (s) => `${s.timeless ? ' · the day, no minute' : ''}${s.minutes ? ` · ${s.minutes} min` : ''}${s.wait ? ` · ${s.wait} of them waiting` : ''}${s.place ? ` · at «${s.place.name}»${s.place.id || s.place.lat !== undefined ? '' : ' (not on the map yet)'}` : ''}${s.what ? ` · ${s.what}` : ''}`

/** Whose hour it is, when it is not plainly theirs of today: « (10:00 of 2027-01-05 in «Лондон», Europe/London)», « (said as 2026-12-30 14:00 by Asia/Vladivostok)». */
export const whoseHour = (s) => (s.of ? ` (${s.said ? `${s.said.time} of ${s.said.start}` : s.time} in «${s.of}», ${s.said?.tz ?? s.tz})` : s.said?.tz ? ` (said as ${s.said.start} ${s.said.time} by ${s.said.tz})` : '')

/** One line of the list. */
export const lineOf = (s) => `${s.id} · ${s.start} ${s.time}${whoseHour(s)} · ${s.repeat}${s.until ? ` until ${s.until}` : ''}${dayLineOf(s)}${s.enabled === false ? ' · paused' : ''} · ${s.event} · «${s.name ?? ''}»${s.thread ? ` · file ${s.thread}${s.step ? ` step ${s.step}` : ''}` : ''}${s.saidAt ? ` · said ${s.saidAt}` : ''}`
