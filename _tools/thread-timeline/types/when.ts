// The times of a chat and its steps in the person's words (node steps 912-2, 912-3; Roma, Telegram 3614: «либо дата либо например вчера
// позавчера»). An island calls them, and the hour is the one
// this element's person lives by, whatever the device that looks thinks of it (`lib/clock-window.mjs`, core step 1036-5).
import { sayDay } from "@/lib/clock-wall.mjs"
import { theClock } from "@/lib/clock-window.mjs"
import { daysFrom } from "@/lib/day-words.mjs"

const DATE = { day: "numeric", month: "long" } as const
/** A moment as this element's person sees it: its day, how many days ago that was, its hour, its short date — of another year with the year. */
function seenAt(unix: number, lang: string) {
  const clock = theClock(), ms = unix * 1000, day = clock.dayAt(ms), today = clock.today(), thisYear = day.slice(0, 4) === today.slice(0, 4)
  return { day, thisYear, ago: daysFrom(day, today), hm: clock.hour(ms, lang), dm: sayDay(day, lang, thisYear ? { day: "numeric", month: "short" } : { day: "numeric", month: "short", year: "numeric" }) }
}

/** A past moment of a row: «14:20», «вчера», «2 дек.», «2 дек. 2025 г.». */
export function whenOf(unix: number, lang: string, yesterday: string): string {
  const { ago, hm, dm } = seenAt(unix, lang)
  return ago === 0 ? hm : ago === 1 ? yesterday : dm
}

/** A past moment of a step, with its minute: «14:20», «вчера 18:05», «3 дек. 11:40»; an earlier year — the date alone. */
export function stampOf(unix: number, lang: string, yesterday: string): string {
  const { ago, hm, dm, thisYear } = seenAt(unix, lang)
  return ago === 0 ? hm : ago === 1 ? `${yesterday} ${hm}` : thisYear ? `${dm} ${hm}` : dm
}

/** A moment ahead — a planned step's minute from the calendar: «пт, 6 дек., 10:00». */
export const soonOf = (unix: number, lang: string): string => theClock().say(unix * 1000, lang, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })

/** 916: the next contact's big words — the day («завтра, 7 декабря», «сегодня, 6 декабря», «пт, 12 декабря») and its time («10:00»). */
export function bigDayOf(unix: number, lang: string, words: { yesterday: string; today: string; tomorrow: string }): { day: string; time: string } {
  const { day, ago, hm } = seenAt(unix, lang), near = ago === 1 ? words.yesterday : ago === 0 ? words.today : ago === -1 ? words.tomorrow : sayDay(day, lang, { weekday: "short" })
  return { day: `${near}, ${sayDay(day, lang, DATE)}`, time: hm }
}
