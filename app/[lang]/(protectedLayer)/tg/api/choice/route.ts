// @api a matter's start choice — the one-message window of the Mini App reads the matter retold and makes the person's press happen
import { NextRequest, NextResponse } from "next/server"
import { readTicket, ticketOfCookie } from "@/lib/auth/telegram-ticket.mjs"
import { chatSql } from "@/lib/chat/server"
import { elementDirOf } from "@/lib/cron/pen.mjs"
import { db } from "@/lib/db"
import { personChat } from "@/lib/matters/dispatch.mjs"
import { pressChoice } from "@/lib/projects/choice-press.mjs"
import { isId } from "@/lib/projects/threads.mjs"
import { adminOfMiniApp, fromOwnPage } from "../../_libs/admin-only"
import { projectPlace } from "../../_libs/projects"
import { choiceFor } from "../../_libs/threads"

// THE START CHOICE'S DOOR (node step 972; Roma, Telegram 1437, 1446, 1456). The window `tg/choice/<id>` draws its shell at once and asks
// here:
//   GET ?file=<id> → { ok, matter: { id, title, place, href, retold, recommend, chosen } }  place — «group › item» in this language; href —
//                    the matter's own screen (where «Обсудить» leads); chosen — the person's press, null while it is still theirs
//   POST { file, do: "work" }        → { ok, started | queued }  972-3: the matter's OWN executor starts now (`runMatter`, why `step`, its
//                                                              task — the agent's retelling: do what needs no person, ask the rest)
//   POST { file, do: "later", when }  → { ok, at }               the matter's next contact at that minute (unix seconds) in WORK mode —
//                                                              the executor wakes then with the same task; the birth's check is replaced
//   POST { file, do: "talk" }        → { ok, href }             nothing starts: the person goes to the matter's screen and its field
// The press itself — `lib/projects/choice-press.mjs` (tested with a fake core); here only its locks.
// 🔒 A press is the person's only: the Mini App's ticket or session (`adminOfMiniApp`), from a page of this site (`fromOwnPage`), JSON.
// Refusals: 400 a bad id, body or minute · 403 not from this site's page · 404 no such file, or no choice asked for it (the window says
// «нет такого дела») · 409 decided already, a closed matter, a minute behind · 502 the core did not start the executor (nothing kept).
// Locked like every door of the Mini App (the admin role and the architect); never cached — the person's own matters.
export const dynamic = "force-dynamic"

const NO_STORE = { "Cache-Control": "no-store" }
const LANG = /^[a-z]{2}$/
const answer = (body: object, status = 200) => NextResponse.json(body, { status, headers: NO_STORE })

export async function GET(req: NextRequest, { params }: { params: Promise<{ lang: string }> }) {
  const who = await adminOfMiniApp(req)
  if (who !== 200) return answer({ ok: false }, who)
  const { lang: asked } = await params
  const lang = LANG.test(asked) ? asked : "en"
  const file = String(req.nextUrl.searchParams.get("file") ?? "")
  if (!isId(file)) return answer({ ok: false, error: "bad-file" }, 400)
  try {
    const c = await choiceFor(file)
    if (!c) return answer({ ok: false, error: "no-file" }, 404)
    const place = projectPlace(`projects/${c.project}/${c.id}`, lang)
    const where = place && "item" in place ? `${place.group.title} › ${place.item.title}` : c.project.replace("/", " › ")
    const href = place && "item" in place ? `${place.item.href}/${c.id}` : `/${lang}/tg/projects/${c.project}/${c.id}`
    return answer({ ok: true, matter: { id: c.id, title: c.title, place: where, href, retold: c.retold, recommend: c.recommend, chosen: c.chosen } })
  } catch (err) {
    console.error("[tg] the start choice is not read:", err)
    return answer({ ok: false, error: "failed" }, 500)
  }
}

type Row = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any
const sql = async (text: string, params: unknown[] = []): Promise<Row[]> =>
  /^\s*(select|with|pragma)\b/i.test(text) ? ((await db.prepare(text).all(...params)) as Row[]) : (await db.prepare(text).run(...params), [])

export async function POST(req: NextRequest, { params }: { params: Promise<{ lang: string }> }) {
  const who = await adminOfMiniApp(req)
  if (who !== 200) return answer({ ok: false }, who)
  if (!fromOwnPage(req)) return answer({ ok: false, error: "press-only" }, 403)
  if (!/^application\/json\b/i.test(req.headers.get("content-type") ?? "")) return answer({ ok: false, error: "json-only" }, 400)
  const { lang: asked } = await params
  const lang = LANG.test(asked) ? asked : "en"
  let b: { file?: unknown; do?: unknown; when?: unknown }
  try { b = await req.json() } catch { return answer({ ok: false, error: "bad-body" }, 400) }
  if (!isId(b.file)) return answer({ ok: false, error: "bad-file" }, 400)
  // the executor answers the very person who pressed — the Telegram id of this screen's signed ticket, never «the first one admitted»
  const tg = personChat(readTicket(ticketOfCookie(req.headers.get("cookie")), (process.env.SETTINGS_SECRET ?? "").trim()))
  try {
    const { status, body } = await pressChoice({ sql, chatSql, dir: elementDirOf() }, { file: b.file as string, pick: String(b.do ?? ""), when: b.when, lang, tg })
    if (status === 200 && (body as { talk?: boolean }).talk) {
      const place = projectPlace(`projects/${(body as { project: string }).project}/${b.file}`, lang)
      return answer({ ok: true, href: place && "item" in place ? `${place.item.href}/${b.file}` : `/${lang}/tg/projects/${(body as { project: string }).project}/${b.file}` })
    }
    return answer(body, status)
  } catch (err) {
    console.error("[tg] the start choice did not happen:", err)
    return answer({ ok: false, error: "failed" }, 500)
  }
}
