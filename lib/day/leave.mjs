// WHEN TO SET OFF (core step 1009; Roma, 2026-12-23, Telegram 4069: «полноценному завершению полного цикла планирования»; pure). A matter with a road is
// useless to be told about at its own minute: the person is to be there by then. So its calendar entry holds, for the day it was counted for,
// `leave: { day, for, time, minutes, by }` — the minute to set off on the person's wall, the hour it was counted for and the road's length — and its reminder comes at that minute instead of
// its own: once a day, never twice. Written only by `keep.mjs`, from the engine's answer; an hour changed by anybody makes it void, and without it the entry
// fires at its time, as ever.
import { zoneNow } from '../clock.mjs'
import { placeMark } from '../cron/mark.mjs'
import { dueNow } from '../cron/moment.cjs'
import { hm, occursOn, ymd } from '../cron/occurs.mjs'

/** The minute this entry is to be told at on that day when it is not its own — «14:26», or null. @param {Record<string, any>} s @param {string} day `YYYY-MM-DD` @returns {string | null} */
export const leaveOn = (s, day) => (s.leave?.day === day && s.leave.for === s.time && /^\d{2}:\d{2}$/.test(s.leave.time ?? '') && s.leave.time < s.time ? s.leave.time : null)

/** What this minute is for the entry: `leave` — time to set off, `time` — its own minute, by the moment it was said for (core step 1036-3), null — nothing. @param {Record<string, any>} s @param {Date} minute @returns {'leave' | 'time' | null} */
export function dueAs(s, minute) {
  if (leaveOn(s, ymd(minute)) === hm(minute) && occursOn(s, minute)) return 'leave'
  return dueNow(s, minute, zoneNow()) ? 'time' : null
}

/** Was it told already, at the minute to set off: its own minute then stays silent. @param {Record<string, any>} s @param {Date} minute @param {Set<string>} ran the run log's «entry@slot» */
export function toldAtLeave(s, minute, ran) {
  const day = ymd(minute), t = leaveOn(s, day)
  return t !== null && ran.has(`${s.id}@${day}T${t}`)
}

const SIGN = { car: '🚗', foot: '🚶', bicycle: '🚲' }
const WORDS = {
  ru: { car: 'Пора выезжать: {d} в пути, быть в {h}.', foot: 'Пора выходить: {d} в пути, быть в {h}.' },
  en: { car: 'Time to leave: {d} on the way, be there at {h}.', foot: 'Time to leave: {d} on the way, be there at {h}.' },
}
/** The entry as its reminder says it at the minute to set off: that line first, its own words under it; an hour of a place — with what its own clock shows then (1036-7). `lasts` — the length in words, `lib/day-words.mjs`.
 *  @template {Record<string, any>} S @param {S} s @param {string} lang @param {(minutes: number, lang: string) => string} lasts @returns {S} */
export function atLeave(s, lang, lasts) {
  const w = WORDS[lang] ?? WORDS.en, foot = s.leave.by === 'foot'
  const head = `${SIGN[s.leave.by] ?? SIGN.car} ${(foot ? w.foot : w.car).replace('{d}', lasts(s.leave.minutes, lang)).replace('{h}', `${s.time}${placeMark(s, lang)}`)}`
  return { ...s, dueFrom: s.leave.time, message: `${head}\n${String(s.message ?? '').trim() || s.name}` }
}
