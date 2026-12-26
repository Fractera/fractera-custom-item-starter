// @api the person's press on a question of the planner
import { NextRequest, NextResponse } from "next/server"
import { plainText } from "@/lib/artifacts/text.mjs"
import { turnNow } from "@/lib/cron/events/thread-bound"
import { elementDirOf } from "@/lib/cron/pen.mjs"
import { personLang } from "@/lib/cron/telegram"
import { answer as pressAnswer, questionOf } from "@/lib/engine/answer.mjs"
import { fileHref } from "@/lib/projects/clock.mjs"
import { personZone } from "@/lib/projects/telegram.mjs"
import { getNode } from "@/lib/projects/threads.mjs"
import { adminOfMiniApp, fromOwnPage } from "../../_libs/admin-only"
import { sql } from "../../_libs/day"
import { personOf } from "../../_libs/person"

// THE PLANNER'S QUESTION (core step 1011-6; Roma, 2026-12-24, Telegram 4105, 4110). The buttons under its message in the general chat open the window `tg/ask/<id>?v=<number>`, and the window presses here;
// so does the chat of its matter, opened from «Ждут вас» with `?ask=<id>` (core step 1015):
//   GET ?id=          → { ok, ask: { id, open, text, at, title, href, options: [{ v, label, quiet?, href? }] } }   `href` — the matter's own screen, `at` — since when it is asked, unix seconds
//   POST { id, v }    → { ok, label }   the press is done; what comes next — another question or the matter's card — goes into the chat by itself
// Refusals: 400 a bad body · 404 no such question · 409 `answered`, `past` (that hour is behind), `no-hour` (nothing fits that day), `no-button`. No model waits here; locked as every door of the Mini App, never cached.
export const dynamic = "force-dynamic"

const say = (body: object, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } })

export async function GET(req: NextRequest) {
  const who = await adminOfMiniApp(req)
  if (who !== 200) return say({ ok: false }, who)
  const q = await questionOf(sql, req.nextUrl.searchParams.get("id") ?? "")
  if (!q) return say({ ok: false, error: "no-ask" }, 404)
  const file = await getNode(sql, q.matter), lang = req.nextUrl.pathname.split("/")[1] || "en"
  const options = (q.buttons as [string, string][]).flatMap(([value, label], v) => (value === "words" ? [] : [{ v, label, ...(value === "later" ? { quiet: true } : {}), ...(value === "box" ? { href: `/${lang}/tg/mail` } : {}) }]))
  return say({ ok: true, ask: { id: q.id, open: q.state === "open", text: plainText(q.text), at: q.shown || q.created_at, title: file?.title ?? "", href: file ? fileHref(file, lang) : null, options } })
}

export async function POST(req: NextRequest) {
  const who = await adminOfMiniApp(req)
  if (who !== 200) return say({ ok: false }, who)
  if (!fromOwnPage(req)) return say({ ok: false, error: "not-here" }, 403)
  const b = (await req.json().catch(() => null)) as { id?: unknown; v?: unknown } | null
  if (typeof b?.id !== "string" || !Number.isInteger(b.v)) return say({ ok: false, error: "bad-body" }, 400)
  try {
    const r = await pressAnswer({ sql, dir: elementDirOf(), env: process.env, lang: personLang(), zone: personZone(process.env), person: personOf(req) }, { question: b.id, v: b.v as number })
    if (!r.ok) return say({ ok: false, error: r.why }, r.why === "gone" ? 404 : 409)
    turnNow()
    return say({ ok: true, label: r.label })
  } catch (err) {
    console.error("[tg] the planner's question was not answered:", err)
    return say({ ok: false, error: "failed" }, 500)
  }
}
