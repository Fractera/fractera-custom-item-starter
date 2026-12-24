// @api what the day asks the person — an hour that does not fit and the ones that do, or a lighter day proposed; one press moves the matters, leaves them, or takes the press back
import { NextRequest, NextResponse } from "next/server"
import { elementDirOf } from "@/lib/cron/pen.mjs"
import { leaveTime, takeTime } from "@/lib/day/answer.mjs"
import { getDayAsk } from "@/lib/day/asks.mjs"
import { leavePlan, takePlan } from "@/lib/day/plan.mjs"
import { NextRefused } from "@/lib/projects/next.mjs"
import { adminOfMiniApp, fromOwnPage } from "../../_libs/admin-only"
import { sql } from "../../_libs/day"
import { personOf } from "../../_libs/person"

// THE DAY'S QUESTION (core step 1009; Roma, 2026-12-23, Telegram 4069: «полноценному завершению полного цикла планирования»). The buttons under the
// message open the window `tg/day/<id>`, and the window presses here:
//   GET ?id=                    → { ok, ask: { id, kind, state, title, line, at, to, leave, free } }   `at` — the hour it was set to, `to` — where a press moved it, `leave` — the
//                                 minute they set off to keep `at` (null — an hour of their own simply moves)
//   POST { id, do: "take", to } → { ok, line, to, was }   the matter to this hour, unix seconds; the message in the chat says the same
//   POST { id, do: "leave" }    → { ok, line }            it stays where the person put it; after a take — back again
//   POST { id, do: "accept" }   → { ok, line, gone? }     a proposal of the day (kind `plan`, line 4): everything it names moves, or nothing; `gone` — the day is another
//                                 one already; its `leave` — «Не надо», and after an accept «Вернуть как было»
// Refusals: 400 a bad body · 404 no such question · 409 the hour is behind, the matter is closed or went another way (`error` names it). No model;
// locked as every door of the Mini App, never cached.
export const dynamic = "force-dynamic"

const answer = (body: object, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } })
const langOf = (req: NextRequest) => req.nextUrl.pathname.split("/")[1] || "en"

export async function GET(req: NextRequest) {
  const who = await adminOfMiniApp(req)
  if (who !== 200) return answer({ ok: false }, who)
  const a = await getDayAsk(sql, req.nextUrl.searchParams.get("id") ?? "")
  if (!a) return answer({ ok: false, error: "no-ask" }, 404)
  const { title, line, at, to, leave, free } = a.data
  const ahead = (t: number) => t * 1000 > Date.now()
  return answer({ ok: true, ask: { id: a.id, kind: a.kind, state: a.state, title, line, at, to: to ?? null, leave: leave && ahead(leave) ? leave : null, free: (free ?? []).filter(ahead) } })
}

export async function POST(req: NextRequest) {
  const who = await adminOfMiniApp(req)
  if (who !== 200) return answer({ ok: false }, who)
  if (!fromOwnPage(req)) return answer({ ok: false, error: "not-here" }, 403)
  const b = (await req.json().catch(() => null)) as { id?: unknown; do?: unknown; to?: unknown } | null
  const id = typeof b?.id === "string" ? b.id : ""
  const how = { lang: langOf(req), person: personOf(req) }
  try {
    const kind = (await getDayAsk(sql, id))?.kind
    if (b?.do === "accept") return answer({ ok: true, ...(await takePlan(sql, elementDirOf(), { id }, how)) })
    if (b?.do === "leave") return answer({ ok: true, ...(await (kind === "plan" ? leavePlan : leaveTime)(sql, elementDirOf(), { id }, how)) })
    if (b?.do === "take" && Number.isInteger(b.to)) return answer({ ok: true, ...(await takeTime(sql, elementDirOf(), { id, to: b.to as number }, how)) })
    return answer({ ok: false, error: "bad-body" }, 400)
  } catch (err) {
    if (err instanceof NextRefused) return answer({ ok: false, error: err.code }, err.code === "no-ask" ? 404 : 409)
    console.error("[tg] the day's question was not answered:", err)
    return answer({ ok: false, error: "failed" }, 500)
  }
}
