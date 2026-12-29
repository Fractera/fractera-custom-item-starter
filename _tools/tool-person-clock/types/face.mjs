// @local — the counting of the tool `tool-person-clock` (core step 1036-4; Roma, 2026-12-29, Telegram 5894, 5896): how a moment looks on a wall, what hour this phone shows, how far two clocks have parted. Pure.
// 🔒 A page counts no zone. The server says the moment and how far a wall stands from Greenwich, in minutes; here the two are added, and the sum is printed as it stands.
const MINUTE = 60_000, HALF = 30 * MINUTE
const pad = (n) => String(n).padStart(2, '0')

/** The server's moment now: what its answer said and what has run since it came. @param {{ at: number, came: number }} answer — `came` by performance.now() @param {number} now — performance.now() */
export const momentOf = ({ at, came }, now) => at + (now - came)

/** «23:24» on a wall that stands `off` minutes from Greenwich. @param {number} ms @param {number} off */
export function hourOf(ms, off) {
  const wall = new Date(ms + off * MINUTE)
  return `${pad(wall.getUTCHours())}:${pad(wall.getUTCMinutes())}`
}

/** @type {Map<string, Intl.DateTimeFormat>} */
const days = new Map()
/** The face of the clock: «29 декабря, вторник», «14:24», «31». In Russian the date goes first, as agreed; any other language keeps its own order.
 *  @param {number} ms @param {number} off @param {string} lang @returns {{ day: string, time: string, seconds: string }} */
export function faceOf(ms, off, lang) {
  if (!days.has(lang)) days.set(lang, new Intl.DateTimeFormat(lang, { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' }))
  const wall = new Date(ms + off * MINUTE), said = /** @type {Intl.DateTimeFormat} */ (days.get(lang))
  const p = Object.fromEntries(said.formatToParts(wall).map((x) => [x.type, x.value]))
  return { day: lang === 'ru' ? `${p.day} ${p.month}, ${p.weekday}` : said.format(wall), time: hourOf(ms, off), seconds: pad(wall.getUTCSeconds()) }
}

/** How far the hour a phone SHOWS stands from Greenwich. A hand that sets the hour itself looks at another clock, so it lands near a whole half hour from the true moment: that much is added to the zone's own distance. A clock
 *  that merely runs wrong is some minutes off and adds nothing. @param {number} zoneOff — of the zone the phone names @param {number} ahead — how far its moment runs before the server's, ms */
export function offShown(zoneOff, ahead) {
  const halves = Math.round(ahead / HALF)
  return Math.abs(ahead - halves * HALF) < 5 * MINUTE ? zoneOff + halves * 30 : zoneOff
}

/** How far two clocks have parted, for words: whole minutes under an hour, then hours and the minutes over them. @param {number} by — ms @returns {{ hours: number, minutes: number }} */
export function partedBy(by) {
  const all = Math.max(1, Math.round(Math.abs(by) / MINUTE))
  return { hours: Math.floor(all / 60), minutes: all % 60 }
}
