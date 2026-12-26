// What waits for the person, turned into what a screen shows (core step 1015, the agreed screens 1–3; Roma, 2026-12-26, Telegram 4761, 4768). Pure: the card of the home and the feed behind it count the same things, so the
// number on the card is the number of the rows. Two sources: the questions about the matters (`open.mjs`) and the letters of whoever gives `mailbox`. A site's request joins them when the browser can hand one over.
import type { TgTone } from "@/components/tg/tg-tone"
import { dayWord, type Letter, linesOf, namesOf, shortName } from "@/lib/mail/face"
import { fill, type Plural, plural } from "@/lib/words"

/** A question about a matter that the person was asked and did not answer. `at` — since when, unix seconds; `day` — it stands in the chat of that day, with its own keys. */
export type WaitMatter = { id: string; matter: string; title: string; text: string; at: number; href: string; day: string | null; icon: string; tone: TgTone; cover: string | null }
/** The door's answer. `letters` null — the mail said nothing this minute: what stood there stands. `more` — how many wait beyond the letters given here. */
export type Waits = { matters: WaitMatter[]; letters: Letter[] | null; more: number }
/** What the card needs of it. `people` — whose letters they are: two of one person are one who waits; `act` — not every one asks for an answer. */
export type WaitSum = { matters: number; matter: string | null; letters: number; people: number; act: boolean; who: string[] }
/** `post` — what is answered: one letter, several. `crowd` — how the language calls two, three … who wait together, by their number. */
export type WaitWords = { matter: string; matters: Plural; reply: Plural; post: [string, string]; act: Plural; crowd: string[]; people: Plural; more: string }
export type WaitRowWords = { letter: string; till: string; draft: string; ready: string }
/** `at` — since when it waits, `till` — until what day, in words; '' — no day is named. */
export type WaitRow = { key: string; at: number; till: string; title: string; hint: string; href: string; matter?: WaitMatter }

/** Cut between two words; a single long one — where the place ends. */
const clip = (s: string, n: number) => (s.length > n ? `${(s.slice(0, n).replace(/\s+\S*$/, "") || s.slice(0, n)).trimEnd()}…` : s)
const capital = (s: string) => (s ? s[0].toLocaleUpperCase() + s.slice(1) : s)

/** The numbers and the names of an answer; where the mail was silent — of the one before. */
export function sumOf(w: Waits, had: WaitSum | null = null): WaitSum {
  const matters = { matters: w.matters.length, matter: w.matters[0]?.title ?? null }
  if (!w.letters) return { ...matters, letters: had?.letters ?? 0, people: had?.people ?? 0, act: had?.act ?? false, who: had?.who ?? [] }
  const who = [...new Set(w.letters.map((l) => shortName(l.who || l.address || "") || l.id))]
  return { ...matters, letters: w.letters.length + w.more, people: who.length + w.more, act: w.letters.some((l) => l.state === "act"), who: who.slice(0, 2) }
}
export const countOf = (s: WaitSum | null) => (s ? s.matters + s.letters : 0)

/** The longest name of a matter that still leaves room for the letters. */
const BESIDE = 16
/** The one sentence of the card, two lines of a phone at most: first what stands without them, then who waits for a letter — by name when there is nothing else, by number beside a matter; a long name of a matter gives way too. */
export function lineOf(s: WaitSum, lang: string, w: WaitWords): string {
  const named = s.matters === 1 && s.matter && (!s.letters || s.matter.length <= BESIDE) ? s.matter : null
  const matters = !s.matters ? "" : named ? fill(w.matter, { title: clip(named, 40) }) : plural(w.matters, s.matters, lang)
  if (!s.letters) return matters
  const names = matters && s.people > 1 ? "" : namesOf(s.who.map((who) => ({ who: clip(who, 28), address: null })), lang, w.more, s.people)
  const letters = fill(plural(s.act ? w.act : w.reply, s.people, lang), { who: names || w.crowd[s.people] || plural(w.people, s.people, lang), what: w.post[s.letters > 1 ? 1 : 0] })
  return matters ? `${matters}, ${letters}` : names ? letters : capital(letters)
}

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
