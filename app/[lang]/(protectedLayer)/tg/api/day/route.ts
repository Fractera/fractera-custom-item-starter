// @api a day of the person — its matters by their minutes, the ones with no minute, the roads between its stops, what would make it lighter, the days that hold something; «Выполнено» of a row
import { NextRequest, NextResponse } from "next/server"
import { elementDirOf } from "@/lib/cron/pen.mjs"
import { dayDone } from "@/lib/day/done.mjs"
import { dayUndone } from "@/lib/engine/matter-sheet.mjs"
import { DoneRefused } from "@/lib/projects/reminder-done.mjs"
import { adminOfMiniApp } from "../../_libs/admin-only"
import { dayFor, offerOf, sql, waysFor } from "../../_libs/day"
import { personOf } from "../../_libs/person"

// THE DAY'S ONE DOOR (core step 1006-2; Roma, 2026-12-23, Telegram 3955): «План», «Дела», the home's tiles and «Карта дня» read a day here.
//   GET ?from=&to=[&mfrom=&mto=]   → { ok, now, matters, timeless, planned? }   `from`, `to` — the phone's own midnights of that day, unix
//                                    seconds (22–26 hours: a day of the changing clocks); `mfrom`, `mto` — the months the calendar shows (≤ 130
//                                    days): `planned` — the moments something is meant for, the browser makes them days of its own wall
//   GET ?from=&to=&ways=<the phone's zone>   → { ok, ways }   the roads between the day's stops (1006-6), counted by the node's engine of time and
//                                    place, which may have to wake: asked after the day itself; `ways.ok: false` — it did not answer
//   GET ?from=&to=&offer=<the phone's zone>  → { ok, offer }   what would make this day lighter (1009): one proposal of the same engine, in words, or null — nothing to
//                                    propose, refused before, or nobody answered; it is pressed at `tg/api/day-ask` by its id
//   POST { do: "undone", entry, from } → { ok }   the tick is taken back: the row lives again with its hour, 409 — it is not done, or its matter is closed (1011-11)
//   POST { do: "done", entry, from } → { ok, did, why? }   «Выполнено»: the row's own thing closed for the day that began at `from`
// Refusals: 400 a bad span or body · 404 no such entry · 409 a check. No model; read at the opening of a screen, never on a timer; locked as every
// door of the Mini App, never cached — the person's own matters.
export const dynamic = "force-dynamic"

const answer = (body: object, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } })
const HOUR = 3600
/** A span of whole seconds within these hours, or null. */
function spanOf(a: string | null, b: string | null, least: number, most: number) {
  const from = Number(a), to = Number(b)
  return a && b && Number.isInteger(from) && Number.isInteger(to) && from > 0 && to - from >= least * HOUR && to - from <= most * HOUR ? { from, to } : null
}

export async function GET(req: NextRequest) {
  const who = await adminOfMiniApp(req)
  if (who !== 200) return answer({ ok: false }, who)
  const q = req.nextUrl.searchParams
  const span = spanOf(q.get("from"), q.get("to"), 22, 26)
  const months = q.has("mfrom") ? spanOf(q.get("mfrom"), q.get("mto"), 24, 130 * 24) : null
  if (!span || (q.has("mfrom") && !months)) return answer({ ok: false, error: "bad-span" }, 400)
  try {
    if (q.has("offer")) return answer({ ok: true, offer: await offerOf(req.nextUrl.pathname.split("/")[1] || "en", personOf(req), span, q.get("offer")) })
    if (q.has("ways")) return answer({ ok: true, ways: await waysFor(personOf(req), span, q.get("ways")) })
    return answer({ ok: true, ...(await dayFor(req.nextUrl.pathname.split("/")[1] || "en", personOf(req), span, months)) })
  } catch (err) {
    console.error("[tg] the day was not read:", err)
    return answer({ ok: false, error: "no-data" }, 503)
  }
}

export async function POST(req: NextRequest) {
  const who = await adminOfMiniApp(req)
  if (who !== 200) return answer({ ok: false }, who)
  let b: { do?: unknown; entry?: unknown; from?: unknown }
  try { b = await req.json() } catch { return answer({ ok: false, error: "bad-body" }, 400) }
  if (!["done", "undone"].includes(String(b.do)) || typeof b.entry !== "string" || !Number.isInteger(b.from)) return answer({ ok: false, error: "bad-body" }, 400)
  try {
    if (b.do === "undone") { const r = (await dayUndone(sql, elementDirOf(), { entry: b.entry, from: b.from as number, lang: req.nextUrl.pathname.split("/")[1] || "en" })) as { ok: boolean; why?: string }; return answer(r, r.ok ? 200 : 409) }
    return answer(await dayDone(sql, elementDirOf(), { entry: b.entry, from: b.from as number, lang: req.nextUrl.pathname.split("/")[1] || "en" }))
  } catch (err) {
    if (err instanceof DoneRefused) return answer({ ok: false, error: err.code }, err.code === "check" ? 409 : 404)
    console.error("[tg] the row of the day was not closed:", err)
    return answer({ ok: false, error: "failed" }, 500)
  }
}
