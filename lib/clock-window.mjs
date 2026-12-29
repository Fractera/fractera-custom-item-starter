// THE ONE CLOCK OF A WINDOW (core step 1036-5; Roma, 2026-12-29, Telegram 5894, 5896). Whatever this element draws — an hour, a date, «сегодня», «завтра» — asks it here and never the device that looks: a phone in Tokyo and
// a phone in Vladivostok show one hour, the one this element's person lives by. The server names the zone and when its wall changes (`clock-page.mjs`), the counting is pure (`clock-wall.mjs`).
//   const clock = useClock()   (`clock.client.ts`) in a component: it is drawn again when the clock is changed · theClock() — the same clock for a helper or an event
//   clock.now()                the server's moment, ms · clock.today() «2026-12-29» · clock.dayAt(ms) · clock.timeAt(ms) «14:05» · clock.momentOf(day, '14:00') · clock.spanOf(day)
//   clock.say(ms, lang, how)   a moment in words · clock.hour(ms, lang) · `sayDay(day, lang, how)` of `clock-wall.mjs` — a named day, nobody's clock
// How long something lasts and how old an answer is — the device's own `Date.now()`: a length has no wall.
import { wallBy } from './clock-wall.mjs'

/** @typedef {{ tz: string, turns: [number, number][] }} Told */
/** Nobody told whose hour it is. In a window — a public page: its visitor's own hours. On the server the process itself lives by the person's clock (`setClock`), and says it at any moment. */
const OWN = wallBy(null, (ms) => -new Date(ms).getTimezoneOffset()) // @person — a visitor of a public page: their own device, their own hours
/** @type {Intl.DateTimeFormatOptions} */
const HOUR = { hour: '2-digit', minute: '2-digit' }

/** @type {Told | null} */
let told = null
/** How far this device's moment runs before the server's, ms. */
let ahead = 0
const now = () => Date.now() - ahead
/** @param {string | null} tz the zone's name; null — nobody told @param {ReturnType<typeof wallBy>} wall */
const make = (tz, wall) => ({ ...wall, tz, now, today: () => wall.dayAt(now()), /** @param {number} ms @param {string} lang */ hour: (ms, lang) => wall.say(ms, lang, HOUR) })
let clock = make(null, OWN)
/** @typedef {ReturnType<typeof make>} PageClock */
/** @param {Told} next */
const stand = (next) => { told = { tz: next.tz, turns: next.turns }; clock = make(next.tz, wallBy(next.turns)) }
if (typeof window !== 'undefined' && window.__clock) stand(window.__clock)

export const theClock = () => clock
/** @type {Set<() => void>} */
const drawn = new Set()
/** @param {() => void} again @returns {() => void} */
export const onClock = (again) => { drawn.add(again); return () => { drawn.delete(again) } }

/** A screen reached without a document of its own starts from what it was drawn with; a window that was told already knows better. @param {Told} next */
export const beginClock = (next) => { if (typeof window !== 'undefined' && !told) stand(next) }
/** What the server's door said: the zone, its turns, and the moment when it came with an answer. Another wall, or a device that proves to run half a minute wrong — every screen is drawn again.
 *  @param {Told} next @param {{ at: number, came: number }} [answer] — `at` the server's moment, `came` by performance.now() */
export function tellClock(next, answer) {
  const was = ahead
  if (answer) ahead = Date.now() - (answer.at + performance.now() - answer.came)
  if (told?.tz === next.tz && JSON.stringify(told.turns) === JSON.stringify(next.turns) && Math.abs(ahead - was) < 30_000) return
  stand(next)
  for (const again of [...drawn]) again()
}
