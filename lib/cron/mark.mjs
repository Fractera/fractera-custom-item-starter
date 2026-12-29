// BY WHOSE CLOCK AN ENTRY LIVES, SAID FOR A PERSON (core step 1036-5; Roma, 2026-12-29, Telegram 5900: «предыдущие сообщения оставленные во Владивостоке сработают с пометкой вовремя так как были оставлены по
// Владивостоку а все следующие созданные уже в Нью-Йорке будут идти с отметкой созданные в Нью-Йорке»; the screens 8 and 9 agreed in 5939). An entry comes here on today's wall (`readSchedule`, `readPlan`), what was said
// of another wall stands beside it (`said`, moment.cjs). Pure, no file: `trail` — the zones this person lived by before (`trailAt` of clock-confirm.mjs); empty — they never moved, and no entry of theirs has a mark.
//   left    «оставлено по Владивостоку: 5 января, 14:00»   its hour was said by another clock; the day is named only when it is another day there, the hour only when it is another hour
//   made    «создано в Нью-Йорке»                          said by the clock of today, after a move
//   place   «по Лондону: 10:00»                            it goes by the clock of its own place, once or every time
// No mark: what repeats, a day with no minute, the code's own hours, a moment named while nobody's clock was known (the letters an element is born with).
import { byOf, inOf } from '../zones.mjs'

const WORDS = {
  ru: { left: (by) => `оставлено по ${by}`, made: (where) => `создано ${where}`, place: (by) => `по ${by}`, onTime: 'Вовремя: ', now: (t) => ` У вас сейчас ${t}.`, that: (t) => `, у вас это ${t}` },
  en: { left: (by) => `set by ${by} time`, made: (_, city) => `set by ${city} time`, place: (by) => `by ${by} time`, onTime: 'On time: ', now: (t) => ` It is ${t} where you are.`, that: (t) => `, ${t} where you are` },
}
const of = (lang) => WORDS[lang] ?? WORDS.en
/** «5 января»: a named day, nobody's clock. `today` — a day of another year than the one that comes to mind (more than ten months away) is said with its year. @param {string} day @param {string} lang @param {string} [today] */
export function dayIn(day, lang, today) {
  const noon = (d) => new Date(`${d}T12:00:00Z`), far = today && Math.abs(noon(day).getTime() - noon(today).getTime()) > 300 * 86_400_000
  return new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'long', ...(far ? { year: 'numeric' } : {}), timeZone: 'UTC' }).format(noon(day))
}

/** @param {Record<string, any>} s @param {{ lang?: string, trail?: string[] }} [who] @returns {{ kind: 'left' | 'made' | 'place', text: string, words: string, hour: string | null } | null} `text` — the whole mark, `words` — without its hour */
export function markOf(s, { lang = 'en', trail = [] } = {}) {
  if (!s || s.timeless || !s.tz) return null
  const w = of(lang), { said } = s, once = s.repeat === 'once', own = said?.tz ?? s.tz, [day, time] = said ? said.shown.split(' ') : []
  // what repeats has no day of its own: the hour alone tells two walls apart
  const same = !said || (said.time === time && (!once || said.start === day)), hour = same ? null : [once && said.start !== day ? dayIn(said.start, lang) : null, said.time].filter(Boolean).join(', ')
  const mark = (kind, words) => ({ kind, words, hour, text: hour ? `${words}: ${hour}` : words })
  if (s.of) return mark('place', w.place(byOf(own, lang)))
  if (!once) return null
  if (said?.tz && (trail.includes(own) || (!s.at && !same))) return mark('left', w.left(byOf(own, lang)))
  if (said) return null
  return trail.length ? mark('made', w.made(inOf(own, lang), byOf(own, lang))) : null
}

const WEEK = { ru: ['каждое воскресенье', 'каждый понедельник', 'каждый вторник', 'каждую среду', 'каждый четверг', 'каждую пятницу', 'каждую субботу'], en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((d) => `every ${d}`) }
const weekday = (day) => new Date(`${day}T12:00:00Z`).getUTCDay()
const SAID = {
  ru: { daily: () => 'каждый день', weekdays: () => 'по будням', weekly: (day) => WEEK.ru[weekday(day)], monthly: (day) => `каждый месяц, ${Number(day.slice(8))} числа,`, yearly: (day) => `каждый год, ${dayIn(day, 'ru')},`,
    whole: (day, time, by) => `${day} в ${time} по ${by}`, will: (t) => `, у вас будет ${t}`, now: (t) => `, сейчас это ${t} у вас`, same: ', у вас столько же' },
  en: { daily: () => 'every day', weekdays: () => 'on weekdays', weekly: (day) => WEEK.en[weekday(day)], monthly: (day) => `every month, on the ${Number(day.slice(8))},`, yearly: (day) => `every year, on ${dayIn(day, 'en')},`,
    whole: (day, time, by) => `${day} at ${time} by ${by} time`, will: (t) => `, ${t} where you are`, now: (t) => `, now ${t} where you are`, same: ', the same where you are' },
}
/** The hour of a place in whole words, both walls in them: «5 января в 10:00 по Лондону, у вас будет 11:00», «каждый понедельник в 10:00 по Лондону, сейчас это 11:00 у вас» (core step 1036-7). What an agent says to
 *  the person as it is: it composes no hour. null — it is an hour of theirs, there is one wall. @param {Record<string, any>} s — an entry on today's wall @param {{ lang?: string }} [who] @returns {string | null} */
export function hourSaid(s, { lang = 'en' } = {}) {
  if (!s?.of || !s.tz || s.timeless) return null
  const w = SAID[lang] ?? SAID.en, l = SAID[lang] ? lang : 'en', there = { start: s.said?.start ?? s.start, time: s.said?.time ?? s.time }, by = byOf(s.said?.tz ?? s.tz, l), once = s.repeat === 'once'
  // what repeats is named by the days of its place, and its day here is told by the weekday
  const day = once ? dayIn(there.start, l) : w[s.repeat](there.start), other = once ? s.start !== there.start : weekday(s.start) !== weekday(there.start) && s.repeat !== 'daily'
  const here = other ? `${once ? dayIn(s.start, l) : new Intl.DateTimeFormat(l, { weekday: 'long', timeZone: 'UTC' }).format(new Date(`${s.start}T12:00:00Z`))}, ${s.time}` : s.time
  return `${w.whole(day, there.time, by)}${!other && s.time === there.time ? w.same : once ? w.will(here) : w.now(here)}`
}
/** The other wall in brackets for a line code writes itself: « (по Лондону: 10:00)»; nothing where one hour stands on both. @param {Record<string, any> | null | undefined} s @param {string} lang */
export const placeMark = (s, lang) => { const m = s?.of ? markOf(s, { lang }) : null; return m?.kind === 'place' && m.hour ? ` (${m.text})` : '' }

/** What a reminder says of its hour when it rings: «Вовремя: оставлено по Владивостоку, 5 января, 14:00. У вас сейчас 23:00.» One that rings at another minute than its own — the time to set off, a restart of the
 *  server — does not say «now». null — nothing to say. @param {Record<string, any>} s @param {{ lang?: string, trail?: string[] }} [who] @returns {string | null} */
export function ringLine(s, who = {}) {
  const m = markOf(s, who)
  if (!m) return null
  const w = of(who.lang), line = m.hour ? `${m.words}${m.kind === 'left' ? ',' : ''} ${m.hour}` : m.words, big = (t) => t[0].toUpperCase() + t.slice(1)
  if (m.kind === 'made' || !m.hour) return `${big(line)}.`
  return s.lateFrom || s.dueFrom ? `${big(line)}${w.that(s.time)}.` : `${w.onTime}${line}.${w.now(s.time)}`
}
/** The words of a reminder with that line under them. @param {Record<string, any>} s @param {string} words @param {{ lang?: string, trail?: string[] }} who */
export const withRing = (s, words, who) => { const line = words ? ringLine(s, who) : null; return line ? `${words}\n${line}` : words }
