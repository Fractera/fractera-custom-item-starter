// @api a proposed matter's start — the one-message window of the Mini App reads the proposal and makes the person's press happen
import { NextRequest, NextResponse } from "next/server"
import { readTicket, ticketOfCookie } from "@/lib/auth/telegram-ticket.mjs"
import { chatSql } from "@/lib/chat/server"
import { elementDirOf } from "@/lib/cron/pen.mjs"
import { db } from "@/lib/db"
import { ELEMENT_SECTION, personChat } from "@/lib/matters/dispatch.mjs"
import { pressChoice } from "@/lib/projects/choice-press.mjs"
import { SECTION_EMOJI } from "@/lib/projects/feed-card.mjs"
import { isId } from "@/lib/projects/threads.mjs"
import { adminOfMiniApp, adminSessionOfMiniApp, fromOwnPage } from "../../_libs/admin-only"
import { projectPlace } from "../../_libs/projects"
import { choiceFor, openChoices } from "../../_libs/threads"

// THE START WINDOW'S DOOR (node step 972; Roma, Telegram 1437, 1446, 1456, 1474–1480). The agent's answer only PROPOSES a matter (a
// draft, `lib/projects/choices.mjs`); its button opens the window `tg/choice/<proposal id>`, which draws its shell at once and asks here:
//   GET ?id=<proposal> → { ok, matter: { id, title, place, retold, recommend, chosen, href, element } }  place — «group › item»;
//                        href — the born file's screen, null while nothing is born; chosen — the person's press, null while it is theirs
//   GET ?open=1        → { ok, matters: [{ id, title, place, emoji, at }], all }  993-11-4: the proposals nobody pressed yet, the newest
//                        first, at most four; `all` — how many wait — «Ждёт вашего решения» on the home of Projects
//   POST { id, do: "work" }        → { ok, started | queued, href }  the file is born and its OWN executor starts now
//   POST { id, do: "later", when } → { ok, at, href }                the file is born, its start on the clock at that minute (work mode)
//   POST { id, do: "talk" }        → { ok, talk, run, href }         the file is born, «Хочу сначала обсудить…» in its talk, the executor
//                                                                     answers there; the window goes to href
//   POST { id, do: "drop" }        → { ok, dropped }                 nothing is born; the decision is kept in this element's talk
// The press itself — `lib/projects/choice-press.mjs` (tested with a fake core); here only its locks.
// 🔒 A press is the person's only: the Mini App's ticket or session (`adminSessionOfMiniApp`), from a page of this site (`fromOwnPage`),
// JSON. Refusals: 400 a bad id, body or minute · 403 not from this site's page · 404 no such proposal (the window says «нет такого
// дела») · 409 decided already, a minute behind · 502 the core did not start the executor (the file stays born, a second press reuses it).
// Never cached — the person's own matters.
export const dynamic = "force-dynamic"

const NO_STORE = { "Cache-Control": "no-store" }
const LANG = /^[a-z]{2}$/
const answer = (body: object, status = 200) => NextResponse.json(body, { status, headers: NO_STORE })
type Row = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any
const sql = async (text: string, params: unknown[] = []): Promise<Row[]> =>
  /^\s*(select|with|pragma)\b/i.test(text) ? ((await db.prepare(text).all(...params)) as Row[]) : (await db.prepare(text).run(...params), [])

/** The born file's screen in this language, or null — nothing born yet. */
function hrefOf(lang: string, project: string, file: string | null): string | null {
  if (!file) return null
  const place = projectPlace(`projects/${project}/${file}`, lang)
  return place && "item" in place ? `${place.item.href}/${file}` : `/${lang}/tg/projects/${project}/${file}`
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ lang: string }> }) {
  const who = await adminOfMiniApp(req)
  if (who !== 200) return answer({ ok: false }, who)
  const { lang: asked } = await params
  const lang = LANG.test(asked) ? asked : "en"
  if (req.nextUrl.searchParams.get("open") === "1") {
    try {
      const { rows, all } = await openChoices()
      const matters = rows.map((r) => {
        const place = projectPlace(`projects/${r.project}`, lang)
        const own = place && "item" in place ? place : null
        const section = projectPlace(`projects/${r.project.split("/")[0]}`, lang)
        const slug = section && "section" in section ? section.section.slug : ""
        return { id: r.id, title: r.title, place: own?.item.title ?? r.project.split("/")[1] ?? "", emoji: (SECTION_EMOJI as Record<string, string>)[slug] ?? "📁", at: r.at }
      })
      return answer({ ok: true, matters, all })
    } catch (err) {
      console.error("[tg] the open proposals are not read:", err)
      return answer({ ok: false, error: "failed" }, 500)
    }
  }
  const id = String(req.nextUrl.searchParams.get("id") ?? "")
  if (!isId(id)) return answer({ ok: false, error: "bad-id" }, 400)
  try {
    const c = await choiceFor(id)
    if (!c) return answer({ ok: false, error: "no-draft" }, 404)
    const place = projectPlace(`projects/${c.project}`, lang)
    const where = place && "item" in place ? `${place.group.title} › ${place.item.title}` : c.project.replace("/", " › ")
    // 993-16: a proposal of «Разработка элементов» — its «В работу» says what it starts: the design of a hand of its own on Opus max
    const home = projectPlace(`projects/${c.project.split("/")[0]}`, lang)
    const element = home !== null && "section" in home && home.section.slug === ELEMENT_SECTION
    return answer({ ok: true, matter: { id: c.id, title: c.title, place: where, retold: c.retold, recommend: c.recommend, chosen: c.chosen, href: hrefOf(lang, c.project, c.file), element } })
  } catch (err) {
    console.error("[tg] the start choice is not read:", err)
    return answer({ ok: false, error: "failed" }, 500)
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ lang: string }> }) {
  const { status: who, session } = await adminSessionOfMiniApp(req)
  if (who !== 200 || !session) return answer({ ok: false }, who)
  if (!fromOwnPage(req)) return answer({ ok: false, error: "press-only" }, 403)
  if (!/^application\/json\b/i.test(req.headers.get("content-type") ?? "")) return answer({ ok: false, error: "json-only" }, 400)
  const { lang: asked } = await params
  const lang = LANG.test(asked) ? asked : "en"
  let b: { id?: unknown; do?: unknown; when?: unknown }
  try { b = await req.json() } catch { return answer({ ok: false, error: "bad-body" }, 400) }
  if (!isId(b.id)) return answer({ ok: false, error: "bad-id" }, 400)
  // the executor answers the very person who pressed — the Telegram id of this screen's signed ticket, never «the first one admitted»
  const tg = personChat(readTicket(ticketOfCookie(req.headers.get("cookie")), (process.env.SETTINGS_SECRET ?? "").trim()))
  try {
    const { status, body } = await pressChoice({ sql, chatSql, dir: elementDirOf() }, { id: b.id as string, pick: String(b.do ?? ""), when: b.when, lang, tg, person: session.userId })
    const { file, project, ...rest } = body as { file?: string | null; project?: string } & Record<string, unknown>
    return answer({ ...rest, href: project ? hrefOf(lang, project, file ?? null) : null }, status)
  } catch (err) {
    console.error("[tg] the start choice did not happen:", err)
    return answer({ ok: false, error: "failed" }, 500)
  }
}
