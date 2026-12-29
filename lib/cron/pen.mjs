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
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { kindOf, kindsLine, usualOf, waitOf } from '../day/kinds.mjs'
import { pointOf } from '../projects/geo.mjs'

export const REPEATS = ['once', 'daily', 'weekdays', 'weekly', 'monthly', 'yearly']
const NODE_ID = /^[a-z0-9]{12,40}$/
/** A letter's id in the node's mail (core step 1015): «Напомнить вечером» of an urgent one. */
const LETTER = /^[A-Za-z0-9_-]{1,64}$/
const PROJECT = /^[a-z0-9][a-z0-9-]{0,60}(\/[a-z0-9][a-z0-9-]{0,60})?$/
const readJson = (f) => { try { return JSON.parse(readFileSync(f, 'utf8')) } catch { return null } }

/** The element's folder: a built server works from its build, so ELEMENT_DIR first (the rule of `due.ts`). */
export const elementDirOf = (fallback = process.cwd()) => process.env.ELEMENT_DIR?.trim() || fallback
export const scheduleFileOf = (dir) => join(dir, 'data', 'cron.json')

/** The person's schedule, or an empty one. */
export function readSchedule(dir) {
  const plan = readJson(scheduleFileOf(dir)) ?? { repeatsPaused: false, schedules: [] }
  if (!Array.isArray(plan.schedules)) plan.schedules = []
  return plan
}

/** The ids of the events this element can run — its catalog. */
export const catalogOf = (dir) => (readJson(join(dir, 'OWN-SERVICE-PROPS', 'CRON.json'))?.events ?? []).map((e) => e.id)

/** The schedule written whole through a temporary file. */
export function saveSchedule(dir, plan) {
  const file = scheduleFileOf(dir)
  mkdirSync(join(dir, 'data'), { recursive: true })
  const next = `${file}.${process.pid}.tmp` // 1011-2: a name of its own — two processes shared one and 52 writes of 300 fell
  writeFileSync(next, JSON.stringify(plan, null, 2) + '\n')
  renameSync(next, file)
}

const RU = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya' }
const slugOf = (name) => [...name.toLowerCase()].map((c) => RU[c] ?? c).join('').normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24) || 'entry'

/** «YYYY-MM-DD HH:MM» on this computer's clock (the person's wall) → { start, time }, or null. */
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

/** The local moment of an entry's first minute. */
const firstMinute = (s) => {
  const [y, mo, d] = s.start.split('-').map(Number)
  const [h, mi] = s.time.split(':').map(Number)
  return new Date(y, mo - 1, d, h, mi)
}

/** A one-time entry whose minute is behind (it fired, or the computer slept through it); a repeating entry never is. */
export const passed = (s, now = new Date()) => s.repeat === 'once' && firstMinute(s) <= now

/** A new entry, checked — not yet in the plan; the caller pushes it and saves. Throws with the words the agent reads.
 *  @param {{ schedules: Record<string, any>[] }} plan
 *  @param {Record<string, unknown>} input — event, name, message?, time, repeat, start, until?, id?, project?, thread?, step?
 *  @param {{ events: string[], now?: Date }} ctx */
export function newEntry(plan, input, { events, now = new Date() }) {
  const event = String(input.event ?? '').trim()
  if (!events.includes(event)) throw new Error(`--event: one of this element's catalog — ${events.join(', ') || 'none (OWN-SERVICE-PROPS/CRON.json)'}`)
  const name = String(input.name ?? '').replace(/\s+/g, ' ').trim().slice(0, 200)
  if (!name) throw new Error('--name "<what it is, in the element\'s default language>"')
  const time = String(input.time ?? '')
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new Error('--time HH:MM, 24 hours')
  const repeat = String(input.repeat ?? '')
  if (!REPEATS.includes(repeat)) throw new Error(`--repeat: ${REPEATS.join(' · ')}`)
  const start = String(input.start ?? '')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || Number.isNaN(Date.parse(start))) throw new Error('--start YYYY-MM-DD (count «tomorrow», «in a week» from today on the clock of the person)')
  const until = input.until == null ? null : String(input.until)
  if (until !== null && (!/^\d{4}-\d{2}-\d{2}$/.test(until) || until < start)) throw new Error('--until YYYY-MM-DD, not before --start')
  if (passed({ repeat, start, time }, now)) throw new Error(`${start} ${time} has already passed on the person's clock`)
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
  return { id, event, name, ...(message ? { message } : {}), saidAt: now.toISOString(), time, repeat, start, ...(until ? { until } : {}), ...dayFields(input), enabled: true, ...bind }
}

export const entryOf = (plan, id) => (id ? plan.schedules.find((s) => s.id === id) ?? null : null)

/** Why the calendar command must not touch this entry — it belongs to a file — or null. */
export const boundWhy = (s) => (s?.thread
  ? `the entry «${s.id}» belongs to the matter ${s.thread}${s.step ? ` (its event ${s.step})` : ''} of the Mini App's Projects: change it through npm run projects -- next | mark | state`
  : null)

/** What the day knows of it, in one tail: « · 40 min · at «Hospiten Sur»». */
export const dayLineOf = (s) => `${s.timeless ? ' · the day, no minute' : ''}${s.minutes ? ` · ${s.minutes} min` : ''}${s.wait ? ` · ${s.wait} of them waiting` : ''}${s.place ? ` · at «${s.place.name}»${s.place.id || s.place.lat !== undefined ? '' : ' (not on the map yet)'}` : ''}${s.what ? ` · ${s.what}` : ''}`

/** One line of the list. */
export const lineOf = (s) => `${s.id} · ${s.start} ${s.time} · ${s.repeat}${s.until ? ` until ${s.until}` : ''}${dayLineOf(s)}${s.enabled === false ? ' · paused' : ''} · ${s.event} · «${s.name ?? ''}»${s.thread ? ` · file ${s.thread}${s.step ? ` step ${s.step}` : ''}` : ''}${s.saidAt ? ` · said ${s.saidAt}` : ''}`
