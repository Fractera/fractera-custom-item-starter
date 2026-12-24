// @api the person's own places — home, work and the rest, a search on their map, what stands under a finger, add, change, delete
import { NextRequest, NextResponse } from "next/server"
import { turnNow } from "@/lib/cron/events/thread-bound"
import { elementDirOf } from "@/lib/cron/pen.mjs"
import { personLang } from "@/lib/cron/telegram"
import { homeCame } from "@/lib/engine/loop.mjs"
import { mapsKept, withEyes } from "@/lib/maps/areas.mjs"
import { placesBy } from "@/lib/maps/place.mjs"
import { mapsSql } from "@/lib/maps/server"
import { toldOf } from "@/lib/maps/told.mjs"
import { pointOf } from "@/lib/projects/geo.mjs"
import { addMyPlace, changeMyPlace, dropMyPlace, listMyPlaces, ownOldPlaces, PLACE_KINDS } from "@/lib/projects/my-places.mjs"
import { adminOfMiniApp, fromOwnPage } from "../../_libs/admin-only"
import { personOf } from "../../_libs/person"

// «МОИ МЕСТА» — THE ONE DOOR OF THE PLACES A PERSON KEEPS (core step 996-2; Roma, 2026-12-22, Telegram 3741–3746). A place is seen by its owner
// and, when they open it, by everyone of this element; it is never tied to a map. The question «добавить в твои места?» keeps its own door
// (`tg/api/place`), the same store (lib/projects/my-places.mjs).
//   GET                                          → { places, areas, alone }  the places this person may see · the ready maps to draw them on (the kept
//                                                   list, the engine is not woken) · alone — nobody else is here, so «общее» means nothing
//   POST { do: "find", words, near? }            → { found, reason, away, area, told }  a name, an address, a kind of place or a map link → up to five;
//                                                   told (1010) — up to two of their own messages that hold these words, with the place each names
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

/** What they once told that these words mean (1010). A link is a point, not words; an engine that is away is not asked again for the place of a story; a
 *  story that cannot be read never takes the map's own answer with it. */
async function toldBy(q: { words: string; near: Point | null; lang: string; person: ReturnType<typeof personOf> }, map: Awaited<ReturnType<typeof placesBy>>) {
  if (/https?:\/\//i.test(q.words)) return []
  try {
    const [places, areas] = await Promise.all([listMyPlaces(mapsSql, q.person), mapsKept(mapsSql)])
    const io = map.reason === "away" ? { find: async () => map } : {}
    return await toldOf(mapsSql, { ...q, places, areas: areas.map((a) => a.name), sure: map.found.some((f) => !f.guess) }, io)
  } catch (err) {
    console.error("[tg] what they told is not read:", err)
    return []
  }
}

/** The planner asked where their home is (1011): what waited for it is asked anew, now with the shops near. A place kept is kept whatever happens here. */
async function homeKept(kind?: string) {
  if (kind !== "home") return
  try { if (await homeCame(mapsSql, elementDirOf(), { lang: personLang() })) turnNow() } catch (err) { console.error("[tg] the planner did not hear of the home:", err) }
}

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
  if (b?.do === "find") {
    const words = String(b.words ?? ""), near = b.near ? pointOf(b.near.lat, b.near.lon) : null
    const map = await placesBy({ words, near, lang })
    return answer({ ok: true, ...map, told: await toldBy({ words, near, lang, person }, map) })
  }
  if (b?.do === "at") {
    const point = pointOf(b.point?.lat, b.point?.lon)
    return point ? answer({ ok: true, ...(await placesBy({ point, lang })) }) : answer({ ok: false, error: "bad-point" }, 400)
  }
  try {
    if (b?.do === "add") {
      const place = await addMyPlace(mapsSql, { person, name: String(b.name ?? ""), lat: Number(b.lat ?? Number.NaN), lon: Number(b.lon ?? Number.NaN), ...fieldsOf(b), source: b.source === "here" ? "here" : "map" })
      await homeKept(place?.kind)
      return answer({ ok: true, place })
    }
    if (b?.do === "change") {
      const place = await changeMyPlace(mapsSql, { person, id: String(b.id ?? ""), ...fieldsOf(b) })
      await homeKept(place?.kind)
      return answer({ ok: true, place })
    }
    if (b?.do === "drop") { await dropMyPlace(mapsSql, { person, id: String(b.id ?? "") }); return answer({ ok: true }) }
    return answer({ ok: false, error: "no-act" }, 400)
  } catch (err) {
    const why = err instanceof Error ? err.message : String(err)
    const code = /no such place|not your place/.test(why) ? 404 : /needs its name/.test(why) ? 400 : /not a point/.test(why) ? 400 : 500
    if (code === 500) console.error("[tg] a place is not kept:", err)
    return answer({ ok: false, error: code === 500 ? "failed" : /name/.test(why) ? "no-name" : /point/.test(why) ? "bad-point" : "no-place" }, code)
  }
}
