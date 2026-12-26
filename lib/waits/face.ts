// What waits for the person, turned into what a screen shows (core step 1015; Roma, 2026-12-26, Telegram 4857, 4860: no new kind of card, one row «Ждёт вас» for whatever cannot go on without them). Pure: the row of the home and the
// feed behind it show the same things. Two sources: the questions about the matters (`open.mjs`) and the letters of whoever gives `mailbox`. A site's request joins them when the browser can hand one over.
import type { TgTone } from "@/components/tg/tg-tone"
import { dayWord, type Letter, linesOf, shortName } from "@/lib/mail/face"
import { fill } from "@/lib/words"

/** A question about a matter that the person was asked and did not answer. `at` — since when, unix seconds; `day` — it stands in the chat of that day, with its own keys. */
export type WaitMatter = { id: string; matter: string; title: string; text: string; at: number; href: string; day: string | null; icon: string; tone: TgTone; cover: string | null }
/** The door's answer. `letters` null — the mail said nothing this minute: what stood there stands. `more` — how many wait beyond the letters given here. */
export type Waits = { matters: WaitMatter[]; letters: Letter[] | null; more: number }
export type WaitRowWords = { letter: string; till: string; draft: string; ready: string }
/** `at` — since when it waits, `till` — until what day, in words; '' — no day is named. */
export type WaitRow = { key: string; at: number; till: string; title: string; hint: string; href: string; matter?: WaitMatter }

const capital = (s: string) => (s ? s[0].toLocaleUpperCase() + s.slice(1) : s)

/** A question without what its row says already: no bold, no name of the matter. «Получилось? «Продлить страховку»» under «Продлить страховку» is «Получилось?». */
export function askOf(text: string, title: string): string {
  const said = text.replace(/\*\*/g, "").replace(/\s+/g, " ").trim(), name = title.replace(/\s+/g, " ").trim()
  const rest = (said.startsWith(`${name}: `) ? said.slice(name.length + 2) : said.split(`: «${name}»`).join("").split(`«${name}»`).join(""))
    .replace(/\s+([?!.,])/g, "$1").replace(/([?!.]),\s*(\p{L})/gu, (_, end: string, next: string) => `${end} ${next.toLocaleUpperCase()}`).replace(/\s+/g, " ").trim()
  return capital(/\p{L}/u.test(rest) ? rest : said)
}

const freshest = (a: WaitRow, b: WaitRow) => b.at - a.at
/** The rows of the feed, the freshest first: `now` — a matter that stands and a letter with a day to it, `later` — a letter that names no day. */
export function rowsOf(w: Waits, lang: string, words: WaitRowWords): { now: WaitRow[]; later: WaitRow[] } {
  const matters = w.matters.map((m): WaitRow => ({ key: m.id, at: m.at, till: "", title: m.title, hint: askOf(m.text, m.title), href: m.href, matter: m }))
  const letter = (l: Letter): WaitRow => {
    const { title, hint } = linesOf(l, lang), day = dayWord(l.term, lang), who = shortName(l.who || "")
    if (l.draft) return { key: l.id, at: l.at, till: day ? fill(words.till, { day }) : "", title: fill(words.draft, { who: who || l.address || "" }), hint: words.ready, href: `/${lang}/mail?side=chat&day=${l.draft}` }
    return { key: l.id, at: l.at, till: day ? fill(words.till, { day }) : "", title: l.state === "wait_me" && who ? fill(words.letter, { who }) : title, hint, href: `/${lang}/mail/letters/${l.id}` }
  }
  const all = w.letters ?? [], due = (l: Letter) => Boolean(dayWord(l.term, lang))
  return { now: [...matters, ...all.filter(due).map(letter)].sort(freshest), later: all.filter((l) => !due(l)).map(letter).sort(freshest) }
}

/** Of the notices — the ones that only repeat a question standing in «Ждёт вас»: one thing is in one place (Roma, 4857). A notice names its matter by the address it carries, an older one by the question's own words. */
export function repeated<N extends { text: string }>(notices: N[], matters: Pick<WaitMatter, "matter" | "text">[]): N[] {
  const plain = (s: string) => s.replace(/\*\*/g, "").replace(/\s+/g, " ").trim().toLocaleLowerCase()
  return notices.filter((n) => matters.some((m) => n.text.includes(`/${m.matter}`) || (plain(m.text).length > 12 && plain(n.text).includes(plain(m.text)))))
}
