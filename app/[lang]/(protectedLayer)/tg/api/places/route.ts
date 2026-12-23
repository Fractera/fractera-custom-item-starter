// @api the person's own places — home, work and the rest, a search on their map, what stands under a finger, add, change, delete
import { NextRequest, NextResponse } from "next/server"
import { mapsKept, withEyes } from "@/lib/maps/areas.mjs"
import { placesBy } from "@/lib/maps/place.mjs"
import { mapsSql } from "@/lib/maps/server"
import { pointOf } from "@/lib/projects/geo.mjs"
import { addMyPlace, changeMyPlace, dropMyPlace, listMyPlaces, ownOldPlaces, PLACE_KINDS } from "@/lib/projects/my-places.mjs"
import { adminOfMiniApp, fromOwnPage } from "../../_libs/admin-only"
import { personOf } from "../../_libs/person"

// «МОИ МЕСТА» — THE ONE DOOR OF THE PLACES A PERSON KEEPS (core step 996-2; Roma, 2026-12-22, Telegram 3741–3746). A place is seen by its owner
// and, when they open it, by everyone of this element; it is never tied to a map. The question «добавить в твои места?» keeps its own door
// (`tg/api/place`), the same store (lib/projects/my-places.mjs).
//   GET                                          → { places, areas, alone }  the places this person may see · the ready maps to draw them on (the kept
//                                                   list, the engine is not woken) · alone — nobody else is here, so «общее» means nothing
//   POST { do: "find", words, near? }            → { found, reason, away, area }  a name, an address, a kind of place or a map link → up to five
//   POST { do: "at", point }                     → { found, reason, away, area }  a tap or the phone → what stands there, or the nearest street
//   POST { do: "add", name, lat, lon, kind, shared, address, source } → { place }
//   POST { do: "change", id, … }                 → { place }   only its owner
//   POST { do: "drop", id }                      → { ok }      only its owner
// Locked like every door of the Mini App; the words and the points come in the body and are kept nowhere but in a saved place.
export const dynamic = "force-dynamic"

const answer = (body: object, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } })
const langOf = (req: NextRequest) => req.nextUrl.pathname.split("/")[1] || "en"
type Point = { lat: number; lon: number }
type Input = { do?: unknown; id?: unknown; words?: unknown; near?: Partial<Point> | null; point?: Partial<Point> | null; name?: unknown; lat?: unknown; lon?: unknown; kind?: unknown; shared?: unknown; address?: unknown; source?: unknown }
const islands = ["island", "island group"]
/** What of a place's own fields came with the press; a field that did not come stays as it was. */
const fieldsOf = (b: Input) => ({
  ...(typeof b.name === "string" ? { name: b.name } : {}),
  ...(b.lat !== undefined || b.lon !== undefined ? { lat: Number(b.lat), lon: Number(b.lon) } : {}),
  ...(typeof b.kind === "string" && PLACE_KINDS.includes(b.kind) ? { kind: b.kind } : {}),
  ...(typeof b.shared === "boolean" ? { shared: b.shared } : {}),
  ...(typeof b.address === "string" || b.address === null ? { address: b.address } : {}),
})

export async function GET(req: NextRequest) {
  const status = await adminOfMiniApp(req)
  if (status !== 200) return answer({ ok: false }, status)
  const person = personOf(req)
  try {
    await ownOldPlaces(mapsSql, person)
    const ready = (await mapsKept(mapsSql)).filter((a) => a.state === "ready" && a.box)
    const areas = (await withEyes(mapsSql, ready, person)).map((a) => ({ id: a.id, name: a.name, box: a.box, sea: islands.includes(a.kind ?? ""), eye: a.eye ?? null }))
    return answer({ ok: true, places: await listMyPlaces(mapsSql, person), areas, alone: person.alone })
  } catch (err) {
    console.error("[tg] the places are not read:", err)
    return answer({ ok: false, error: "no-data" }, 503)
  }
}

export async function POST(req: NextRequest) {
  const status = await adminOfMiniApp(req)
  if (status !== 200) return answer({ ok: false }, status)
  if (!fromOwnPage(req)) return answer({ ok: false, error: "not-here" }, 403)
  const b = (await req.json().catch(() => null)) as Input | null
  const person = personOf(req)
  const lang = langOf(req)
  if (b?.do === "find") return answer({ ok: true, ...(await placesBy({ words: String(b.words ?? ""), near: b.near ? pointOf(b.near.lat, b.near.lon) : null, lang })) })
  if (b?.do === "at") {
    const point = pointOf(b.point?.lat, b.point?.lon)
    return point ? answer({ ok: true, ...(await placesBy({ point, lang })) }) : answer({ ok: false, error: "bad-point" }, 400)
  }
  try {
    if (b?.do === "add") {
      const place = await addMyPlace(mapsSql, { person, name: String(b.name ?? ""), lat: Number(b.lat ?? Number.NaN), lon: Number(b.lon ?? Number.NaN), ...fieldsOf(b), source: b.source === "here" ? "here" : "map" })
      return answer({ ok: true, place })
    }
    if (b?.do === "change") return answer({ ok: true, place: await changeMyPlace(mapsSql, { person, id: String(b.id ?? ""), ...fieldsOf(b) }) })
    if (b?.do === "drop") { await dropMyPlace(mapsSql, { person, id: String(b.id ?? "") }); return answer({ ok: true }) }
    return answer({ ok: false, error: "no-act" }, 400)
  } catch (err) {
    const why = err instanceof Error ? err.message : String(err)
    const code = /no such place|not your place/.test(why) ? 404 : /needs its name/.test(why) ? 400 : /not a point/.test(why) ? 400 : 500
    if (code === 500) console.error("[tg] a place is not kept:", err)
    return answer({ ok: false, error: code === 500 ? "failed" : /name/.test(why) ? "no-name" : /point/.test(why) ? "bad-point" : "no-place" }, code)
  }
}
