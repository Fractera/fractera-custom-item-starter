// @api the clock of this element's person: the moment of the server, whose zone it goes by, the clocks of the world, «Да, совпадает»
import { revalidatePath } from "next/cache"
import { NextRequest, NextResponse } from "next/server"
import { readTicket, ticketOfCookie } from "@/lib/auth/telegram-ticket.mjs"
import { zoneHere, zoneNow } from "@/lib/clock.mjs"
import { clockKnown } from "@/lib/clock-ask.mjs"
import { whoseIsWrong } from "@/lib/clock-confirm.mjs"
import { changeSeen, clockPressed, clockSeen, clocksOf, mayTurn } from "@/lib/clock-door.mjs"
import { turnNow } from "@/lib/cron/events/thread-bound"
import { elementDirOf, readSchedule } from "@/lib/cron/pen.mjs"
import { allowed } from "@/lib/cron/telegram"
import { adminSessionOfMiniApp, fromOwnPage } from "../../_libs/admin-only"
import { sql } from "../../_libs/day"

// THE PERSON'S CLOCK (core step 1036-4; Roma, 2026-12-29, Telegram 5894, 5896, the screens 1–4 agreed in 5939). The server stands in one place, its person in another: until they say whose hour it is, nothing
// here knows an hour of theirs. What it answers and what a press means — `lib/clock-door.mjs`; here are the locks and who looks.
//   GET                                   → { ok, at, tz, off, turns, city, confirmed, may, ask, today }   `at` — the moment, ms; `off` — how far that wall stands from Greenwich, minutes; `ask` — this very viewer is asked
//   GET ?list=1&phone=<zone>&off=<min>    → the same with { here: { tz, city, off } | null, rows: [{ tz, label, off, mine? }] }
//   GET ?then=<zone>                      → { ok, change: { by, was, repeats, left } | null }   what would follow (core step 1036-5): what repeats goes by it, the dated ones that keep the former place
//   POST { do: "confirm", tz, chosen, sure, phone: { tz, off } } → { ok, kept, change } · { ok, ask: { phone, shown } } — the phone shows another hour: nothing is written; `change` — null the first time
//   POST { do: "compare", ahead }         → { ok, wrong: { whose: "server" | "phone" | null, by } | null }   the two moments part: a third clock is asked whose is wrong
// 403 — another person's clock: the architect in the panel looks and says nothing for them. No model, no timer, never cached.
export const dynamic = "force-dynamic"

const say = (body: object, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } })
const langOf = (req: NextRequest) => req.nextUrl.pathname.split("/")[1] || "en"
const dirOf = () => process.env.SERVICE_DATA_DIR?.trim() ?? ""

/** Who looks. The ticket is read here once more: at the machine itself a session is the architect's whatever ticket came with it. */
async function viewerOf(req: NextRequest) {
  const { status, session } = await adminSessionOfMiniApp(req)
  if (!session) return { status, view: null }
  const ticket = readTicket(ticketOfCookie(req.headers.get("cookie")), (process.env.SETTINGS_SECRET ?? "").trim()), people = allowed()
  return { status, view: { ticket, people, architect: (session.roles ?? []).includes("architect"), who: ticket ?? (people.length === 1 ? people[0] : session.userId) } }
}

export async function GET(req: NextRequest) {
  const { status, view } = await viewerOf(req)
  if (!view) return say({ ok: false }, status)
  const lang = langOf(req), q = req.nextUrl.searchParams, off = q.get("off")
  if (q.has("then")) return say({ ok: true, change: zoneHere().from === "person" ? changeSeen(readSchedule(elementDirOf()), { was: zoneNow(), tz: q.get("then"), lang }) : null })
  return say({ ok: true, ...clockSeen(view, { dir: dirOf(), lang }), ...(q.has("list") ? clocksOf({ phone: q.get("phone"), off: off && /^-?\d{1,3}$/.test(off) ? Number(off) : null, lang }) : {}) })
}

export async function POST(req: NextRequest) {
  const { status, view } = await viewerOf(req)
  if (!view) return say({ ok: false }, status)
  if (!fromOwnPage(req)) return say({ ok: false, error: "not-here" }, 403)
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null
  if (b?.do === "compare") return say({ ok: true, wrong: await whoseIsWrong(Number(b.ahead)) })
  if (b?.do !== "confirm") return say({ ok: false, error: "bad-body" }, 400)
  if (!mayTurn(view)) return say({ ok: false, error: "not-yours" }, 403)
  const dir = dirOf()
  if (!dir) return say({ ok: false, error: "no-data-folder" }, 503)
  try {
    const lang = langOf(req), was = zoneNow(), first = zoneHere().from !== "person", said = clockPressed(b, { dir, who: view.who, lang })
    if (!said) return say({ ok: false, error: "no-such-zone" }, 400)
    // the question leaves the chat and what waited is taken up beside the answer: Telegram's seconds are not theirs to wait for
    const change = "kept" in said && !first ? changeSeen(readSchedule(elementDirOf()), { was, tz: said.kept.tz, lang }) : null
    if ("kept" in said && said.kept.tz !== was) for (const app of ["tg", "mail", "browser", "admin"]) revalidatePath(`/[lang]/(protectedLayer)/${app}`, "layout") // pages drawn by the former wall
    if ("kept" in said) void clockKnown({ sql, dir: elementDirOf(), env: process.env, lang, was, first }).then(({ words }) => { if (words) turnNow() }, (e) => console.error("[tg] what waited for the clock waits on:", e))
    return say({ ok: true, ...said, ...("kept" in said ? { change } : {}) })
  } catch (e) {
    console.error("[tg] the person's clock was not kept:", e)
    return say({ ok: false, error: "not-kept" }, 500)
  }
}
