// @api the person's street maps — the areas they chose, a search with sizes, load one, delete one
import { NextRequest, NextResponse } from "next/server"
import { readTicket, ticketOfCookie } from "@/lib/auth/telegram-ticket.mjs"
import { areaOf, dropMap, isAreaId, mapsKept, mapsNow, orderMap, withEyes } from "@/lib/maps/areas.mjs"
import { askAreas } from "@/lib/maps/engine.mjs"
import { mapsSql, tellMaps } from "@/lib/maps/server"
import { adminOfMiniApp, fromOwnPage } from "../../_libs/admin-only"
import { personOf } from "../../_libs/person"

// «КАРТЫ» — THE ONE DOOR OF THE SCREEN (core step 996, the cabin's part 1; Roma, 2026-12-22, Telegram 3675, 3680, 3703; the five stills 3707–3712).
//   GET                          → { areas, away }        the chosen areas with the engine's word on each; asked by the open screen, never by a clock
//   GET ?kept=1                  → { areas }              the list as it is kept, the engine is not woken — the quiet line of «Настройки»
//   GET ?find=<words>            → { found, reason }      a town or an island: up to five areas, the first with its size — nothing is downloaded
//   GET ?lat=<n>&lon=<n>         → { found, reason }      «Район вокруг меня»: the phone's point goes with the call and is kept nowhere
//   GET ?area=<id>               → { found, reason }      the size of one of them
//   POST { do: "order", area }   → { ok, area, reason }   «Загрузить» — only by the person's press on this very site
//   POST { do: "drop", id }      → { ok, reason }         «Остановить», «Удалить карту»
// Locked like every door of the Mini App; never cached.
export const dynamic = "force-dynamic"

const answer = (body: object, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } })
const langOf = (req: NextRequest) => req.nextUrl.pathname.split("/")[1] || "en"
type Found = NonNullable<ReturnType<typeof areaOf>>

async function find(input: Record<string, unknown>, lang: string) {
  const r = await askAreas("find", { ...input, lang })
  if (!r.ok) return { ok: true, found: [], reason: String(r.reason ?? "away"), away: r.away ?? null }
  return { ok: true, found: ((r.areas ?? []) as object[]).map(areaOf).filter((a): a is Found => a !== null), reason: null, away: null }
}

export async function GET(req: NextRequest) {
  const who = await adminOfMiniApp(req)
  if (who !== 200) return answer({ ok: false }, who)
  const q = req.nextUrl.searchParams
  const lang = langOf(req)
  if (q.get("kept") === "1") return answer({ ok: true, areas: await mapsKept(mapsSql) })
  const words = (q.get("find") ?? "").trim().slice(0, 80)
  if (words) return answer(await find({ text: words }, lang))
  if (isAreaId(q.get("area"))) return answer(await find({ area: q.get("area") }, lang))
  if (q.has("lat") && q.has("lon")) {
    const lat = Number(q.get("lat"))
    const lon = Number(q.get("lon"))
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return answer({ ok: false, reason: "no-point" }, 400)
    return answer(await find({ point: { lat, lon } }, lang))
  }
  // the open screen saw an area end: whoever closed the screen still hears it in the chat, and nobody hears it twice (areas.mjs)
  const { areas, away, fresh } = await mapsNow(mapsSql, { lang })
  if (fresh.length) await tellMaps(lang)
  return answer({ ok: true, areas: await withEyes(mapsSql, areas, personOf(req)), away })
}

export async function POST(req: NextRequest) {
  const who = await adminOfMiniApp(req)
  if (who !== 200) return answer({ ok: false }, who)
  if (!fromOwnPage(req)) return answer({ ok: false, reason: "not-here" }, 403)
  const input = (await req.json().catch(() => null)) as { do?: unknown; area?: unknown; id?: unknown } | null
  const lang = langOf(req)
  if (input?.do === "order") {
    const by = readTicket(ticketOfCookie(req.headers.get("cookie")), (process.env.SETTINGS_SECRET ?? "").trim())
    const r = await orderMap(mapsSql, { area: areaOf(input.area as object), by, lang })
    return answer(r, r.ok ? 200 : 409)
  }
  if (input?.do === "drop") {
    const r = await dropMap(mapsSql, input.id, { lang })
    return answer(r, r.ok ? 200 : 409)
  }
  return answer({ ok: false, reason: "no-act" }, 400)
}
