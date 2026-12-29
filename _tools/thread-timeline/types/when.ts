// The times of a chat and its steps in the person's words (node steps 912-2, 912-3; Roma, Telegram 3614: «либо дата либо например вчера
// позавчера»). Pure: every hour is read off the wall the caller names, its person's — never off the device that looks (2.0.0, core step 1036-5).

/** What these words ask of a wall; the clock of an element's window (`useClock()`) answers all three. A moment is in milliseconds. */
export interface TimelineClock {
  now: () => number
  /** the day that wall shows at a moment, `YYYY-MM-DD` */
  dayAt: (ms: number) => string
  /** a moment in words, on that wall */
  say: (ms: number, lang: string, how: Intl.DateTimeFormatOptions) => string
}

const HOUR = { hour: "2-digit", minute: "2-digit" } as const
const SHORT = { day: "numeric", month: "short" } as const
const LONG = { day: "numeric", month: "long" } as const

/** A moment as that wall shows it: how many days ago it was, its hour, its short date — of another year with the year. */
function seenAt(unix: number, lang: string, clock: TimelineClock) {
  const ms = unix * 1000
  const day = clock.dayAt(ms)
  const today = clock.dayAt(clock.now())
  const thisYear = day.slice(0, 4) === today.slice(0, 4)
  return {
    thisYear,
    ago: Math.round((Date.parse(today) - Date.parse(day)) / 86_400_000), // the names of two days, nobody's clock
    hm: clock.say(ms, lang, HOUR),
    dm: clock.say(ms, lang, thisYear ? SHORT : { ...SHORT, year: "numeric" }),
  }
}

/** A past moment of a row: «14:20», «вчера», «2 дек.», «2 дек. 2025 г.». */
export function whenOf(unix: number, lang: string, yesterday: string, clock: TimelineClock): string {
  const { ago, hm, dm } = seenAt(unix, lang, clock)
  return ago === 0 ? hm : ago === 1 ? yesterday : dm
}

/** A past moment of a step, with its minute: «14:20», «вчера 18:05», «3 дек. 11:40»; an earlier year — the date alone. */
export function stampOf(unix: number, lang: string, yesterday: string, clock: TimelineClock): string {
  const { ago, hm, dm, thisYear } = seenAt(unix, lang, clock)
  return ago === 0 ? hm : ago === 1 ? `${yesterday} ${hm}` : thisYear ? `${dm} ${hm}` : dm
}

/** A moment ahead — a planned step's minute from the calendar: «пт, 6 дек., 10:00». */
export function soonOf(unix: number, lang: string, clock: TimelineClock): string {
  return clock.say(unix * 1000, lang, { weekday: "short", ...SHORT, ...HOUR })
}

/** 916: the next contact's big words — the day («завтра, 7 декабря», «сегодня, 6 декабря», «пт, 12 декабря») and its time («10:00»). */
export function bigDayOf(unix: number, lang: string, words: { yesterday: string; today: string; tomorrow: string }, clock: TimelineClock): { day: string; time: string } {
  const { ago, hm } = seenAt(unix, lang, clock)
  const near = ago === 1 ? words.yesterday : ago === 0 ? words.today : ago === -1 ? words.tomorrow : clock.say(unix * 1000, lang, { weekday: "short" })
  return { day: `${near}, ${clock.say(unix * 1000, lang, LONG)}`, time: hm }
}
