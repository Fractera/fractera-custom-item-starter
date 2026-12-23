// @api how a road is counted — the person's own choice: how they go, the spare minutes, where the minutes come from; one road counted by it
import { NextRequest, NextResponse } from "next/server"
import { countRoad, keepRoad, roadKept } from "@/lib/maps/road.mjs"
import { mapsSql } from "@/lib/maps/server"
import { adminOfMiniApp, fromOwnPage } from "../../_libs/admin-only"
import { personOf } from "../../_libs/person"

// «ДОРОГА» — THE ONE DOOR OF THE CHOICE (core step 996-4; Roma, 2026-12-22, the still `8-road.png`). Kept per person (lib/maps/road.mjs).
//   GET                                               → { road }   { by, spare, count } of whoever looks; the engine is not woken
//   POST { do: "keep", by?, spare?, count? }          → { road }   one press; what it does not name stays
//   POST { do: "count", from, to, by, spare, count }  → { trip }   one road by these answers: minutes · spare · all · metres · line · how · why
// Locked like every door of the Mini App; the points come in the body and are kept nowhere.
export const dynamic = "force-dynamic"

const answer = (body: object, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } })
type Point = { lat: number; lon: number }
type Input = { do?: unknown; by?: unknown; spare?: unknown; count?: unknown; from?: Point; to?: Point }

export async function GET(req: NextRequest) {
  const status = await adminOfMiniApp(req)
  if (status !== 200) return answer({ ok: false }, status)
  try { return answer({ ok: true, road: await roadKept(mapsSql, personOf(req)) }) } catch (err) {
    console.error("[tg] how a road is counted is not read:", err)
    return answer({ ok: false, error: "no-data" }, 503)
  }
}

export async function POST(req: NextRequest) {
  const status = await adminOfMiniApp(req)
  if (status !== 200) return answer({ ok: false }, status)
  if (!fromOwnPage(req)) return answer({ ok: false, error: "not-here" }, 403)
  const b = (await req.json().catch(() => null)) as Input | null
  if (b?.do === "count") {
    const trip = await countRoad({ from: b.from as Point, to: b.to as Point }, { by: String(b.by), spare: Number(b.spare), count: String(b.count) })
    return trip ? answer({ ok: true, trip }) : answer({ ok: false, error: "bad-point" }, 400)
  }
  if (b?.do !== "keep") return answer({ ok: false, error: "no-act" }, 400)
  try { return answer({ ok: true, road: await keepRoad(mapsSql, personOf(req), { by: b.by, spare: b.spare, count: b.count }) }) } catch (err) {
    console.error("[tg] how a road is counted is not kept:", err)
    return answer({ ok: false, error: "failed" }, 500)
  }
}
