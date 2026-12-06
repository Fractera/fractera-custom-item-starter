// The times of a chat and its steps in the person's words (node steps 912-2, 912-3; Roma, Telegram 3614: «либо дата либо например вчера
// позавчера»). Pure; an island calls them in the person's browser, so the clock is the person's own.

const dayOf = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime()
const daysAgo = (d: Date, now: Date) => Math.round((dayOf(now) - dayOf(d)) / 86_400_000)
const hm = (d: Date, lang: string) => new Intl.DateTimeFormat(lang, { hour: "2-digit", minute: "2-digit" }).format(d)
const dm = (d: Date, lang: string, now: Date) =>
  new Intl.DateTimeFormat(lang, d.getFullYear() === now.getFullYear() ? { day: "numeric", month: "short" } : { day: "numeric", month: "short", year: "numeric" }).format(d)

/** A past moment of a row: «14:20», «вчера», «2 дек.», «2 дек. 2025 г.». */
export function whenOf(unix: number, lang: string, yesterday: string, now = new Date()): string {
  const d = new Date(unix * 1000)
  const ago = daysAgo(d, now)
  if (ago === 0) return hm(d, lang)
  if (ago === 1) return yesterday
  return dm(d, lang, now)
}

/** A past moment of a step, with its minute: «14:20», «вчера 18:05», «3 дек. 11:40»; an earlier year — the date alone. */
export function stampOf(unix: number, lang: string, yesterday: string, now = new Date()): string {
  const d = new Date(unix * 1000)
  const ago = daysAgo(d, now)
  if (ago === 0) return hm(d, lang)
  if (ago === 1) return `${yesterday} ${hm(d, lang)}`
  return d.getFullYear() === now.getFullYear() ? `${dm(d, lang, now)} ${hm(d, lang)}` : dm(d, lang, now)
}

/** A moment ahead — a planned step's minute from the calendar: «пт, 6 дек., 10:00». */
export function soonOf(unix: number, lang: string): string {
  return new Intl.DateTimeFormat(lang, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(unix * 1000))
}

/** 916: the next contact's big words — the day («завтра, 7 декабря», «сегодня, 6 декабря», «пт, 12 декабря») and its time («10:00»). */
export function bigDayOf(unix: number, lang: string, words: { yesterday: string; today: string; tomorrow: string }, now = new Date()): { day: string; time: string } {
  const d = new Date(unix * 1000)
  const ahead = -daysAgo(d, now)
  if (ahead === -1) return { day: `${words.yesterday}, ${new Intl.DateTimeFormat(lang, { day: "numeric", month: "long" }).format(d)}`, time: hm(d, lang) }
  const date = new Intl.DateTimeFormat(lang, { day: "numeric", month: "long" }).format(d)
  const near = ahead === 0 ? words.today : ahead === 1 ? words.tomorrow : new Intl.DateTimeFormat(lang, { weekday: "short" }).format(d)
  return { day: `${near}, ${date}`, time: hm(d, lang) }
}
