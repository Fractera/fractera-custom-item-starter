// The words of a day (core step 984; Roma, 2026-12-23, Telegram 3935: «если он нажмёт следующий день то лучше показать слово завтра вместо
// даты а если в любой другой день то показать дату»). A day is `YYYY-MM-DD` on the person's own wall. The words come from the browser's own
// language data (Intl), so all 82 languages have them and no dictionary is kept.

const DAY = 86_400_000
const utc = (iso) => Date.parse(`${iso}T00:00:00Z`)

/** The day of a Date on this wall. In a page — of the calendar's own `Date` alone: it carries the name of a day; what day a moment falls on is said by `theClock().dayAt` (`clock-window.mjs`). */
// @person — the server's process lives by the person's clock; in a page it is the name of a day in the calendar
export const isoOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** A day as the calendar's own Date: its midnight on this wall. */
export function dateOf(iso) {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d) // @person — the name of a day, as the calendar carries it
}

/** How many days from `from` to `to`; a change of the clocks never shifts it. */
export const daysFrom = (from, to) => Math.round((utc(to) - utc(from)) / DAY)

/** «сегодня», «завтра», «вчера» — in words; any other day — its date with the weekday, and the year when it is another one. */
export function dayWords(iso, today, lang) {
  const n = daysFrom(today, iso)
  if (Math.abs(n) <= 1) return new Intl.RelativeTimeFormat(lang, { numeric: 'auto' }).format(n, 'day')
  const year = iso.slice(0, 4) === today.slice(0, 4) ? {} : { year: 'numeric' }
  return new Intl.DateTimeFormat(lang, { weekday: 'short', day: 'numeric', month: 'long', ...year, timeZone: 'UTC' }).format(new Date(utc(iso)))
}

/** The same under a screen's title: a near day says its date too — «сегодня, 23 декабря». */
export function dayLine(iso, today, lang) {
  const word = dayWords(iso, today, lang)
  if (Math.abs(daysFrom(today, iso)) > 1) return word
  return `${word}, ${new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(utc(iso)))}`
}

/** Minutes of a day as its clock: 570 → 09:30. */
export const clockOf = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.round(m) % 60).padStart(2, '0')}`

/** The first day of a week as the calendar counts it (0 — Sunday); a browser that does not know says Monday. */
export function weekStart(lang) {
  try {
    const l = new Intl.Locale(lang)
    return ((l.getWeekInfo?.() ?? l.weekInfo)?.firstDay ?? 1) % 7
  } catch { return 1 }
}

/** A length of time in the language's own short words: «14 мин», «1 ч 56 мин», «2 ч». @param {number} minutes @param {string} lang */
export function lastsWords(minutes, lang) {
  const say = (n, unit) => new Intl.NumberFormat(lang, { style: 'unit', unit, unitDisplay: 'short' }).format(n)
  const all = Math.max(0, Math.round(minutes)), h = Math.floor(all / 60), m = all % 60
  return [h ? say(h, 'hour') : '', m || !h ? say(m, 'minute') : ''].filter(Boolean).join(' ')
}
