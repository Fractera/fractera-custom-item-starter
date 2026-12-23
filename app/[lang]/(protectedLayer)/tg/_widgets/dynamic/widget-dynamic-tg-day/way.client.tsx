"use client"
// @local — the road to the place of the matter under the needle (core step 1006-4; the still agreed 2026-12-23): from the stop before it this day,
// else from home, drawn on the person's own map and counted by the door of «Дорога» — its minutes, its way of going. No home, no map, no answer:
// what is known is said, the rest is left out; a road counted by a straight line says so. `big` — the face «Карты», else a fragment.

import { Navigation, Map as MapIcon } from "lucide-react"
import { useEffect, useState } from "react"
import { type Pin, StreetMap } from "@/components/maps/street-map.client"
import { TgRowView } from "@/components/tg/tg-row"
import { Button } from "@/components/ui/button"
import { mapsHref } from "@/lib/maps/words.mjs"
import { distanceM, far } from "@/lib/projects/geo.mjs"
import { googleMapsUrl, openOutside } from "../../../_components/tg-location.client"
import { areaAt, type MapArea, type MyPlace, placesDoor } from "../../../_components/tg-places-door.client"
import { type Road, roadDoor, type RoadTrip } from "../../../_components/tg-road-door.client"
import { plural } from "../../../_libs/words"
import { useRested } from "./rested.client"
import type { DayUi } from "./ui.i18n"

/** A stop of the day: `n` — its number in the day's order. */
export type Stop = { name: string; lat: number; lon: number; n: number }
type Ground = { places: MyPlace[]; areas: MapArea[]; road: Road | null }

const HERE = 60 // metres: the same place
const trips = new Map<string, RoadTrip>()
let kept: Ground | null = null // the person's places, maps and way of going — one reading for the window

function useGround(lang: string): Ground | null {
  const [, redraw] = useState(0)
  useEffect(() => {
    if (kept) return
    let live = true
    void Promise.all([placesDoor(lang), roadDoor(lang)]).then(([p, r]) => {
      if (p.ok) kept = { places: p.places ?? [], areas: p.areas ?? [], road: r.road ?? null }
      if (live) redraw((n) => n + 1)
    })
    return () => { live = false }
  }, [lang])
  return kept
}

const within = (a: MapArea, p: { lat: number; lon: number }) => p.lon >= a.box[0] && p.lon <= a.box[2] && p.lat >= a.box[1] && p.lat <= a.box[3]

export function Way({ lang, to, before, ui, big = false }: { lang: string; to: Stop; before: Stop | null; ui: DayUi["way"]; big?: boolean }) {
  const ground = useGround(lang)
  const [drawn, setDrawn] = useState(true)
  const home = ground?.places.find((p) => p.mine && p.kind === "home") ?? null
  const road = ground?.road ?? null
  const start = before ?? home
  const from = start && distanceM(start, to) > HERE ? start : null
  const key = from && road ? [from.lat, from.lon, to.lat, to.lon, road.by, road.count].join("/") : null
  const { value: trip } = useRested(trips, key, async () => (await roadDoor(lang, { do: "count", from: { lat: from?.lat, lon: from?.lon }, to: { lat: to.lat, lon: to.lon }, ...road })).trip ?? null, true)

  const area = areaAt(ground?.areas ?? [], to)
  const mapped = area !== null && within(area, to)
  const line = mapped && from && within(area, from) ? trip?.line ?? null : null
  const isHome = (p: { lat: number; lon: number }) => home !== null && distanceM(home, p) <= HERE
  const pin = (p: { lat: number; lon: number; n?: number }, id: string): Pin => ({ id, lat: p.lat, lon: p.lon, ...(isHome(p) ? { look: "home" as const } : p.n ? { look: "stop" as const, text: String(p.n) } : { look: "place" as const }) })
  const ends = from && mapped && within(area, from) ? [pin(from, "from"), pin(to, "to")] : [pin(to, "to")]
  const said = [
    from ? `${from.name} → ${to.name}` : to.name,
    trip && road ? `${plural(ui.minutes, trip.minutes, lang)} ${ui.by[road.by]}` : null,
    trip?.how === "line" ? ui.rough : null,
    big && trip?.metres != null ? far(trip.metres, lang) : null,
  ].filter(Boolean).join(", ")

  return (
    <figure className="flex flex-col gap-2" data-block="tg-moment-way" data-way={trip ? trip.how : from ? "counting" : "place"}>
      {mapped && drawn ? (
        <div className="overflow-hidden rounded-xl" data-block="tg-moment-way-map">
          <StreetMap
            base={`/${lang}/tg/api/maps/picture`} box={area.box} className={big ? "h-[38dvh] min-h-60 w-full" : "h-44 w-full"} fit={[...ends, ...(line ?? []).map(([lon, lat]) => ({ lat, lon }))]}
            interactive={big} label={ui.label} lang={lang} line={line} onFail={() => setDrawn(false)} pins={ends} sea={area.sea} zoom={15}
          />
        </div>
      ) : null}
      <figcaption data-block="xm6vv" className="text-[length:var(--fs-small)] text-foreground/65">{said}</figcaption>
      {big ? <Button className="mt-1 h-11 w-full" onClick={() => openOutside(googleMapsUrl(to.lat, to.lon))} variant="secondary"><Navigation aria-hidden className="size-4" />{ui.google}</Button> : null}
      {big && ground && !mapped ? <div className="-mx-4" data-block="tg-moment-way-load"><TgRowView hint={ui.loadHint} href={mapsHref(lang)} media={<MapIcon aria-hidden className="size-[18px]" />} title={ui.load} tone="green" /></div> : null}
    </figure>
  )
}
