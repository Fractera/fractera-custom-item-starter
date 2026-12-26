// What «Почта» says about the box and its letters, turned into what a screen shows (core step 1015, part 1). Pure: the branch `mail/`, «Дела» and the home read the same words, so no two screens
// name one letter differently. The bodies are the element's own contract (`GET /api/contract` of whoever gives `mailbox`).
import { smallCard } from "@/lib/chat/small-card.mjs"

export type MailReason = { code: string; title: string; why: string; at?: number; retryAt?: number; until?: number; sure?: boolean }
export type MailSettings = { on: boolean; gmailLabels: boolean; urgentNow: boolean; digest: { on: boolean; at: string }; spamOut: boolean; name?: string | null; notYet?: string[] }
export type MailFirst = { since: string; total: number; done: number; ended: number | null; letters: number; mailings: number; notices: number; important: number; rest: number }
/** `here` — is there an element that gives `mailbox` on this node; without it no screen of the mail says anything else. */
export type MailState = {
  here: boolean
  state?: "none" | "no_password" | "first_pass" | "working" | "trouble" | "off"
  box?: { address: string; name?: string | null; provider?: string; account?: string; passwordPage?: string } | null
  password?: boolean; consentAt?: number | null; looked?: number | null; next?: number | null
  first?: MailFirst | null; reasons?: MailReason[]; settings?: MailSettings; counts?: { closed: number; rules: number }
}
/** One correspondence. `did`, `doneAt` — only of one that was dealt with: how and at what second. */
export type Letter = {
  id: string; who: string | null; address: string | null; line: string | null; topic: string | null; state: string; request?: boolean; term?: string | null; amount?: string | null
  sure?: boolean; by?: string; letters?: number; at: number; spam?: boolean; files?: string[]; did?: "answered" | "marked"; doneAt?: number
  /** a reply to it is ready: the day whose chat holds it */
  draft?: string
}
export type MailDay = {
  day: string; since: string; letters: number; total: number; waiting: Letter[]; done: Letter[]; rest: Letter[]
  quiet: { mailings: number; notices: number; closed: number }; more?: { waiting: number; done: number; rest: number }
}
export type Topic = { id: string; name: string; own: boolean; threads: number; letters: number; line: string | null }
export type Topics = { since: string; letters: number; gmailLabels: boolean; states: Record<string, number>; topics: Topic[]; unsure: number }
export type Closed = { id: string; kind: "address" | "domain" | "folder"; value: string; name: string | null; on: boolean; closedAt: number; count: number }

/** An address was typed and its password never given: no letter was read yet. The mail gives such a box a first pass of noughts (✗ 26 Dec 2026, live: «Настройки» showed the address as if it were connected). */
const neverIn = (s: MailState) => s.state === "no_password" && !s.looked && !s.first?.ended && !s.first?.done
/** The first thing a person needs here: `absent` — no such element on this node; `connect` — no box, or its password was never given; `day` — the letters. */
export function stepOf(s: MailState | null): "silent" | "absent" | "connect" | "day" {
  if (!s) return "silent"
  if (!s.here) return "absent"
  return !s.state || s.state === "none" || neverIn(s) ? "connect" : "day"
}

/** These wait for new letters of a password; the others pass by themselves or are the person's own word. */
const BY_PASSWORD = new Set(["password_revoked", "password_wrong", "no_app_passwords"])
export const asksPassword = (r: MailReason | null | undefined) => BY_PASSWORD.has(String(r?.code))
/** Why the mail is not read now, or null: it is. */
export const reasonOf = (s: MailState | null): MailReason | null => s?.reasons?.[0] ?? null

/** What the home says of the mail: `connect` — nobody connected it, `password` — Google does not take its password, `works` — connected today; null — nothing to say: all is well, the person turned it off, or there is none here. */
export type MailPlate = { kind: "connect" | "password" | "works"; address?: string | null }
export function mailPlate(s: MailState | null, now = new Date()): MailPlate | null {
  const step = stepOf(s)
  if (step === "connect") return { kind: "connect" }
  if (step !== "day" || !s || s.state === "off" || s.settings?.on === false) return null
  if (asksPassword(reasonOf(s)) || s.state === "no_password") return { kind: "password" }
  return s.consentAt && new Date(s.consentAt * 1000).toDateString() === now.toDateString() ? { kind: "works", address: s.box?.address ?? null } : null
}

const dayOf = (iso: string, lang: string) => { const [y, m, d] = iso.split("-").map(Number); return new Intl.DateTimeFormat(lang, { day: "numeric", month: "long" }).format(new Date(y, m - 1, d)) }
/** «15 декабря». */
export const dayWord = (iso: string | null | undefined, lang: string) => (iso && /^\d{4}-\d{2}-\d{2}$/.test(iso) ? dayOf(iso, lang) : "")

/** «11:48» for a letter of this day, «вчера» for one of the day before, «18 дек» for an older one — on the clock of whoever reads. */
export function hourOf(at: number, day: string, lang: string): string {
  const d = new Date(at * 1000), iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
  const [y, m, n] = day.split("-").map(Number), eve = new Date(y, m - 1, n - 1).toDateString() === d.toDateString()
  if (eve) return new Intl.RelativeTimeFormat(lang, { numeric: "auto" }).format(-1, "day")
  return iso === day ? new Intl.DateTimeFormat(lang, { hour: "2-digit", minute: "2-digit" }).format(d) : new Intl.DateTimeFormat(lang, { day: "numeric", month: "short" }).format(d).replace(".", "")
}

/** The two lines of a row. Whoever waits is named first and then what they want; of the rest the thing comes first and then whose it is and till when. */
export function linesOf(l: Letter, lang: string): { title: string; hint: string } {
  const who = l.who || l.address || "—", waits = l.state === "wait_me" || l.state === "act" || l.state === "wait_them"
  if (waits || !l.line) return { title: who, hint: l.line ?? l.address ?? "" }
  return { title: l.line, hint: [who, dayWord(l.term, lang)].filter(Boolean).join(" · ") }
}

/** «Вы ответили 26 дек, 14:12:05» — what a letter that was dealt with looks like: the thin card of every feed (core step 1016), an envelope for a cover. */
export function doneCard(l: Letter, { lang, answered, marked, href }: { lang: string; answered: string; marked: string; href: string }) {
  const { title, hint } = linesOf(l, lang), name = l.who && l.line && title !== l.line ? `${l.who}: ${l.line}` : title || hint
  const at = l.doneAt ? new Intl.DateTimeFormat(lang, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", second: "2-digit" }).format(new Date(l.doneAt * 1000)).replace(".", "") : ""
  return smallCard({ title: name, line: (l.did === "marked" ? marked : answered).replace("{at}", () => at), sign: "✉️", href }, { lang })
}

/** «Марта» of «Марта, хозяйка квартиры»: a name inside a sentence goes without what it is explained by. */
export const shortName = (who: string) => who.split(",")[0].trim() || who.trim()

/** «Фонд Norte и Марта» — who waits: two by name, the others by their number («Фонд Norte, Марта и ещё 1»). `more` — the words of that number: «и ещё {n}». */
export function namesOf(list: Pick<Letter, "who" | "address">[], lang: string, more: string, total = list.length): string {
  const names = [...new Set(list.map((l) => shortName(l.who || l.address || "")).filter(Boolean))].slice(0, 2), left = total - names.length
  return left > 0 && names.length ? `${names.join(", ")} ${more.replace("{n}", String(left))}` : new Intl.ListFormat(lang, { type: "conjunction" }).format(names)
}

/** A label of the mail (core step 1015, Roma, Telegram 4896): Gmail keeps its name, the colour lives here. */
export type LabelColor = "red" | "orange" | "yellow" | "green" | "blue" | "violet" | "grey"
/** `ready` — it is there from the first day; `phrase` — all the unread mailings of `offers` in one phrase (Roma, 4918, 4922). */
export type MailRule = { id: string; fixed?: boolean; ready?: boolean; phrase?: string | null; name: string; text: string; label: { name: string; color: LabelColor }; chat: boolean; letters?: number; unread?: number }
/** One mailing of the group `offers`: `thread` opens its letter, `line` is there once the mail has read it. */
export type Offer = { id: string; thread?: string | null; from: string; subject: string; line?: string | null; until?: string | null; at: number; unread?: boolean }
/** How a rule was understood: kept by nobody until the person says so. */
export type RuleDraft = { id: string; name: string; letters: string; text: string; label: { name: string; color: LabelColor } }
