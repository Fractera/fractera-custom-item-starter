// THE WALL A PAGE DRAWS BY (core step 1036-5; Roma, 2026-12-29, Telegram 5894; the table of 1036: «the page never prints by the clock of the device that looks»). A page counts no zone: a phone may hang
// in another city, carry old tables or have never heard of the zone. The server says how far this element's wall stands from Greenwich and when that changes — `turns`, made by `clock-page.mjs`; the page
// adds the two and draws the sum as if it were Greenwich's. Pure: no zone, no `Date` of the device, no network. The window's one clock over it — `clock-window.mjs`.
//   turns  [[from, minutes to the east], …], from the past on; the first holds from the beginning of time, the last for everything after.
//   day    `YYYY-MM-DD`, the name of a day: nobody's clock. A moment is always in milliseconds here, a span in seconds, as the doors of a day speak.
const MINUTE = 60_000, DAY = 86_400_000
const pad = (n) => String(n).padStart(2, '0')
const utc = (day, time = '00:00') => Date.parse(`${day}T${time}:00Z`)

/** So many days on. @param {string} day @param {number} n */
export const dayOn = (day, n) => new Date(utc(day) + n * DAY).toISOString().slice(0, 10) // @utc — the name of a day, no clock can move it
/** The first day of a month so many months on. @param {string} day @param {number} n */
export function monthOn(day, n) {
  const m = Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7)) - 1 + n
  return `${String(Math.floor(m / 12)).padStart(4, '0')}-${pad((m % 12) + 1)}-01`
}

/** The same date a month on; a month that has no such date — its last day. @param {string} day */
export function monthLater(day) {
  const last = dayOn(monthOn(day, 2), -1), same = `${last.slice(0, 8)}${day.slice(8)}`
  return same > last ? last : same
}

const SPAN = 2 * 366 * DAY
/** Every change of a wall about this moment, two years behind and two ahead. @param {(ms: number) => number} offAt — how far it stands from Greenwich at a moment, minutes to the east @param {number} now ms
 *  @returns {[number, number][]} */
export function turnsBy(offAt, now) {
  const first = Math.floor(now / DAY) * DAY - SPAN
  let off = offAt(first)
  /** @type {[number, number][]} */
  const turns = [[0, off]]
  for (let day = first; day < first + 2 * SPAN; day += DAY) {
    let from = day, to = day + DAY
    if (offAt(to) === off) continue
    while (to - from > MINUTE) { const mid = from + Math.floor((to - from) / 2 / MINUTE) * MINUTE; if (offAt(mid) === off) from = mid; else to = mid }
    turns.push([to, off = offAt(to)])
  }
  return turns
}

const makers = new Map()
/** A moment of Greenwich in words. One maker for a language and a form: making one costs a phone more than all of its answers. */
function inWords(ms, lang, how) {
  const key = `${lang} ${JSON.stringify(how)}`
  let f = makers.get(key)
  if (!f) makers.set(key, f = new Intl.DateTimeFormat(lang, { ...how, timeZone: 'UTC' })) // @utc — the wall is already added
  return f.format(ms)
}
/** A named day in words: «пятница, 2 января». It is the same day on every wall. @param {string} day @param {string} lang @param {Intl.DateTimeFormatOptions} how @returns {string} */
export const sayDay = (day, lang, how) => inWords(utc(day), lang, how)

/** The wall itself. `turns` null — a wall that says at any moment where it stands (`offAt`): its turns are looked up when a moment has to be found.
 *  @param {[number, number][] | null} turns @param {(ms: number) => number} [offAt] */
export function wallBy(turns, offAt = (ms) => {
  let off = turns?.[0]?.[1] ?? 0
  for (let i = 1; turns && i < turns.length && turns[i][0] <= ms; i++) off = turns[i][1]
  return off
}) {
  /** The moment shown as Greenwich would show it: its UTC fields are this wall's. */
  const shown = (ms) => ms + offAt(ms) * MINUTE
  const dayAt = (ms) => new Date(shown(ms)).toISOString().slice(0, 10) // @utc — the wall is already added
  const timeAt = (ms) => new Date(shown(ms)).toISOString().slice(11, 16) // @utc — the wall is already added
  /** The moment at which this wall shows that hour of that day. The night the clocks go back shows it twice: the first. The night they go forward does not show it at all: the first minute that is there. */
  const momentOf = (day, time = '00:00') => {
    const as = utc(day, time), t = turns ?? turnsBy(offAt, as)
    for (let i = 0; i < t.length; i++) {
      const at = as - t[i][1] * MINUTE
      if (i && at < t[i][0]) return t[i][0]
      if (i === t.length - 1 || at < t[i + 1][0]) return at
    }
    return as
  }
  const span = (from, to) => ({ from: momentOf(from) / 1000, to: momentOf(to) / 1000 })
  return {
    offAt, dayAt, timeAt, momentOf,
    /** The span of a day, its end not in it. @param {string} day */
    spanOf: (day) => span(day, dayOn(day, 1)),
    /** The span the calendar's dots are asked for: from the first day of the month before to the end of the month after the next. @param {string} day */
    monthsOf: (day) => span(monthOn(day, -1), monthOn(day, 3)),
    /** A moment (seconds) as a minute of that day: before it — 0, after it — 1440. @param {number} at @param {{ from: number, to: number }} day */
    minuteIn: (at, { from, to }) => {
      if (at <= from) return 0
      if (at >= to) return 1440
      const [h, m] = timeAt(at * 1000).split(':').map(Number)
      return h * 60 + m
    },
    /** A moment in words, on this wall. @param {number} ms @param {string} lang @param {Intl.DateTimeFormatOptions} how */
    say: (ms, lang, how) => inWords(shown(ms), lang, how),
  }
}
