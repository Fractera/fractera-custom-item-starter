import "server-only"
import { toneOf } from "@/components/tg/tg-tone"
import { facesOf } from "@/lib/day/day.mjs"
import { dayAt } from "@/lib/engine/desk.mjs"
import { personLang } from "@/lib/cron/telegram"
import type { Letter, MailState } from "@/lib/mail/face"
import { stepOf } from "@/lib/mail/face"
import { withDrafts } from "@/lib/waits/drafts.mjs"
import { neighbourFetch } from "@/lib/neighbour.mjs"
import { personZone } from "@/lib/projects/telegram.mjs"
import type { WaitMatter, Waits } from "@/lib/waits/face"
import { openQuestions } from "@/lib/waits/open.mjs"
import { sql } from "./day"
import { groupsBySlug } from "./projects"

// WHAT WAITS FOR THE PERSON, FOR THE HOME AND ITS FEED (core step 1015, the agreed screens 1–3): the questions about their matters, dressed as the day's rows are, and the letters the node's mail says are waited for.

/** The card never waits for the mail longer than this. */
const MAIL_MS = 3000
type Said = { status: number; body: Record<string, unknown> | null }

const inTime = <T,>(job: Promise<T>, ms: number): Promise<T | null> => { let t: ReturnType<typeof setTimeout>; return Promise.race([job, new Promise<null>((done) => { t = setTimeout(() => done(null), ms) })]).finally(() => clearTimeout(t)) }
const mail = async (path: string, more: Record<string, string> = {}): Promise<Said> => {
  const r = await neighbourFetch("provides:mailbox", `${path}?${new URLSearchParams({ lang: personLang(), ...more })}`, { signal: AbortSignal.timeout(MAIL_MS) })
  return { status: r.status, body: (await r.json().catch(() => null)) as Said["body"] }
}
const NONE = { letters: [] as Letter[], more: 0 }
/** The letters somebody waits for: none — no such element, no box, the first pass still goes on, or the person turned the mail off; null — it said nothing this minute. */
async function lettersNow(zone: string): Promise<{ letters: Letter[] | null; more: number }> {
  const silent = { letters: null, more: 0 }
  try {
    const got = await inTime(Promise.all([mail("/api/mailbox"), mail("/api/mail-day", { day: dayAt(new Date(), zone), zone })]), MAIL_MS)
    if (!got) return silent
    const [box, day] = got, state = box.status === 200 && box.body ? ({ ...box.body, here: true } as MailState) : null
    if (state && (stepOf(state) !== "day" || state.settings?.on === false || state.state === "first_pass")) return NONE
    if (day.status >= 400 && day.status < 500) return NONE
    const list = day.status === 200 ? (day.body?.waiting as Letter[] | undefined) : undefined
    if (!Array.isArray(list)) return silent
    const left = Number((day.body?.more as { waiting?: number } | undefined)?.waiting ?? 0)
    return { letters: list.map(({ id, who, address, line, topic, state: s, term, at }) => ({ id, who, address, line, topic, state: s, term, at })), more: Number.isInteger(left) && left > 0 ? left : 0 }
  } catch (e) { return /no element on this node gives/i.test(String((e as Error)?.message)) ? NONE : silent }
}

/** `lang` — the language of the page that asks: its addresses lead inside it. Throws when the matters cannot be read; the mail never makes it throw. */
export async function waitsFor(lang: string): Promise<Waits> {
  const zone = personZone(process.env), today = dayAt(new Date(), zone)
  const [asked, letters] = await Promise.all([openQuestions(sql, { zone }), lettersNow(zone)])
  const faces = await facesOf(sql, asked.map((q) => q.matter)), groups = groupsBySlug(lang)
  const matters = asked.map((q): WaitMatter => {
    const group = groups.get(q.project.split("/")[0]) ?? null
    // a question of the planner's talk is decided in the chat of its day, where its keys are; another one — in its matter, which shows it by `ask` (`asked.client.tsx`)
    const href = q.day ? `/${lang}/tg/plan${q.day === today ? "" : `?day=${q.day}`}` : `/${lang}/tg/projects/${q.project}/${q.matter}?ask=${q.id}`
    return { ...q, href, icon: group?.icon ?? "calendar-days", tone: group ? toneOf(group.icon) : "gray", cover: faces.get(q.matter)?.cover ?? null }
  })
  return { matters, ...(await withDrafts(sql, letters)) }
}
