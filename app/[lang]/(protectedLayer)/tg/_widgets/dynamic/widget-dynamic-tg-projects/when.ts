// The times of the Mini App's tree in the person's words (node step 912-2; Roma, Telegram 3614: «если это файл … либо дата либо
// например вчера позавчера»): today — the time, yesterday — the word, this year — the day and month, earlier — with the year. Pure;
// the islands call it in the person's browser, so the clock is the person's own.

/** A past moment of a row: «14:20», «вчера», «2 дек», «2 дек 2025». */
export function whenOf(unix: number, lang: string, yesterday: string, now = new Date()): string {
  const d = new Date(unix * 1000)
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime()
  const diff = Math.round((day(now) - day(d)) / 86_400_000)
  if (diff === 0) return new Intl.DateTimeFormat(lang, { hour: "2-digit", minute: "2-digit" }).format(d)
  if (diff === 1) return yesterday
  const sameYear = d.getFullYear() === now.getFullYear()
  return new Intl.DateTimeFormat(lang, sameYear ? { day: "numeric", month: "short" } : { day: "numeric", month: "short", year: "numeric" }).format(d)
}

/** A moment ahead — a planned step's minute from Cron: «пт, 6 дек, 10:00». */
export function soonOf(unix: number, lang: string): string {
  return new Intl.DateTimeFormat(lang, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(unix * 1000))
}
