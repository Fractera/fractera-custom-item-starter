"use client"
// @local — what the day's screens stand on: the person's places, the areas of their own street maps, how they count a road (core step 1006-4). One reading for
// the window, shared by the road to a matter («План») and by «Карта дня». Bound to this widget.
import { useEffect, useState } from "react"
import { type MapArea, type MyPlace, placesDoor } from "../../../_components/tg-places-door.client"
import { type Road, roadDoor } from "../../../_components/tg-road-door.client"

export type Ground = { places: MyPlace[]; areas: MapArea[]; road: Road | null }
type Point = { lat: number; lon: number }
let kept: Ground | null = null

export function useGround(lang: string): Ground | null {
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

export const within = (a: MapArea, p: Point) => p.lon >= a.box[0] && p.lon <= a.box[2] && p.lat >= a.box[1] && p.lat <= a.box[3]
/** The area that holds the most of these points; none — no map of these places. */
export function areaOf(areas: MapArea[], points: Point[]): MapArea | null {
  const held = areas.map((a) => ({ a, n: points.filter((p) => within(a, p)).length })).sort((x, y) => y.n - x.n)[0]
  return held?.n ? held.a : null
}
