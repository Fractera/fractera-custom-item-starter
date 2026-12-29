// WHOSE HOUR IS IT (core step 1036-4; Roma, 2026-12-29, Telegram 5896: «совпадает с вашим? И кнопка да совпадает либо кнопка изменить»). One person, one element, one clock: the zone they
// confirmed, `zone.json` of its bot. This is the rule of the press, the pen of that file and the question whose clock runs wrong. No page and no model here.
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { setClock } from './clock.mjs'
import { clash } from './cron/moment.cjs'
import { nameOf, offOf, showing } from './zones.mjs'

/** @typedef {{ tz?: string | null, off?: number | null }} Phone — the zone the phone names and how far its own wall stands from Greenwich, in minutes. The second is what the person sees: a phone with old tables names Almaty and shows the hour of before. */

/** What a «Да, совпадает» means. `shown` — the zone whose hour stood before them; `chosen` — they took it from the list by hand; `sure` — the answer to the second question; `lang` — of the screen.
 *   the phone shows that very hour → the phone's own name is kept, so that its summer is its own: Lagos and Madrid are one hour in December and two clocks in a year;
 *                                    a row taken by hand that is another clock within the year is kept as they took it
 *   the phone shows another hour   → asked once more, with both hours; the answer is kept as it is, and `against` remembers what the phone said
 *   the phone's name shows another hour than the phone itself → the name says nothing: what they confirmed is kept, and the second question names a clock of the world that shows the phone's hour
 *  @param {{ shown: string, chosen?: boolean, sure?: boolean, phone?: Phone | null, lang?: string }} press @param {number} [now] @returns {{ keep: string, against?: string } | { ask: { phone: string, shown: string } } | null} null — no such zone */
export function meant({ shown, chosen = false, sure = false, phone = null, lang = 'en' }, now = Date.now()) {
  const said = nameOf(shown), own = nameOf(phone?.tz), told = Number.isFinite(phone?.off)
  if (!said) return null
  if (!own && !told) return { keep: said }
  const wall = told ? Number(phone?.off) : offOf(now, own), name = own && offOf(now, own) === wall ? own : null
  if (offOf(now, said) === wall) return { keep: !name || (chosen && clash(said, name, now)) ? said : name }
  const other = name ?? showing(now, wall, lang)
  return sure || !other ? { keep: said, ...(own ? { against: own } : {}) } : { ask: { phone: other, shown: said } }
}

export const zoneFileOf = (dir) => join(dir, 'channel', 'telegram', 'zone.json')
/** What is kept: `{ tz, at, source, who, was, trail, against, by }`, or null. The core writes the same file (`npm run zone`), without `who`. @param {string} dir — the element's data folder */
export function keptZone(dir) {
  try { const z = JSON.parse(readFileSync(zoneFileOf(dir), 'utf8')); return nameOf(z.tz) ? z : null } catch { return null }
}
/** The zones they lived by before this one, in order; empty — they never moved. @param {string | null | undefined} dir @returns {string[]} */
export const trailAt = (dir) => (dir ? keptZone(dir)?.trail ?? [] : [])
const HOUR = 3_600_000
/** A former clock joins the trail when it is another one within the year and stood an hour or more: a slip of the hand put right a minute later is no move. */
function trailAfter(before, tz, now) {
  const trail = Array.isArray(before?.trail) ? before.trail.filter((z) => nameOf(z)) : []
  if (!before || !clash(before.tz, tz, now) || now - Date.parse(before.at) < HOUR) return trail
  return [...trail.filter((z) => z !== before.tz), before.tz].slice(-20)
}
/** The person's clock is kept and this process counts by it at once. Whole or not at all: a file half written would be nobody's clock.
 *  `source` — by which road it came: the clock on a screen, the words they said (`by`), or another element of theirs, where they said it (`by` — which one).
 *  @param {string} dir @param {{ tz: string, who: string, against?: string, by?: string, source?: 'widget' | 'words' | 'shared' }} what @param {Date} [now] */
export function keepZone(dir, { tz, who, against, by, source = 'widget' }, now = new Date()) {
  const file = zoneFileOf(dir), before = keptZone(dir), trail = trailAfter(before, tz, now.getTime()), part = `${file}.${process.pid}.part`
  const zone = { tz, at: now.toISOString(), source, who, was: before?.tz ?? null, ...(trail.length ? { trail } : {}), ...(against ? { against } : {}), ...(by ? { by: String(by).slice(0, 300) } : {}) }
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(part, `${JSON.stringify(zone, null, 2)}\n`)
  renameSync(part, file)
  setClock()
  return zone
}

// ── the moment itself: two clocks part, whose is wrong ──────────────────────────────────────────────────────────────────────────────────────────
export const APART = 90_000
/** Is the server's own clock right, or the phone's? A third one is asked, and only when these two part: the date in the head of Telegram's answer.
 *  @param {number} ahead — how far the phone's moment runs before the server's, ms @param {{ witness?: () => Promise<number | null>, now?: () => number }} [io]
 *  @returns {Promise<{ whose: 'server' | 'phone' | null, by: number } | null>} `by` — how far that clock runs ahead, ms, below zero — behind; `whose: null` — nobody to ask, only that they part; null — they agree */
export async function whoseIsWrong(ahead, { witness = telegramsMoment, now = Date.now } = {}) {
  if (!Number.isFinite(ahead) || Math.abs(ahead) < APART) return null
  const true_ = await witness().catch(() => null)
  if (true_ == null) return { whose: null, by: ahead }
  const server = now() - true_, phone = server + ahead
  return Math.abs(server) > Math.abs(phone) ? { whose: 'server', by: server } : { whose: 'phone', by: phone }
}
async function telegramsMoment() {
  const r = await fetch('https://api.telegram.org/', { method: 'HEAD', redirect: 'manual', cache: 'no-store', signal: AbortSignal.timeout(4000) }), ms = Date.parse(r.headers.get('date') ?? '')
  return Number.isNaN(ms) ? null : ms
}
