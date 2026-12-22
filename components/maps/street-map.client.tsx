"use client"
// @part street-map — a street map of a loaded area, drawn on the phone from this element's own door: never a byte from outside. Its box or a
// point with a mark; still by default (a picture in a list), `interactive` — moved and zoomed by fingers. The library (MapLibre) comes only
// when a map is on the screen. A phone that cannot draw it (no WebGL) — nothing is drawn and `onFail` says so: the screen stays whole.
// Core step 996, part 1 (Roma, 2026-12-22, Telegram 3666, 3675: his own street maps, no Google face; the still 3712).
// The credit «© OpenStreetMap» stays on every map: it is the licence of the data, never a decoration to remove.

import "maplibre-gl/dist/maplibre-gl.css"
import { useEffect, useRef } from "react"
import { cn } from "@/lib/utils"

type Point = { lat: number; lon: number }
type Props = {
  /** the door that gives the pieces, from the site's root: `/ru/tg/api/maps/picture` */
  base: string
  lang: string
  /** what a reader hears instead of the picture */
  label: string
  /** west, south, east, north — the whole area in view when no point is given */
  box?: number[] | null
  /** look here, close enough to read the streets */
  eye?: Point | null
  /** a mark on the map */
  mark?: Point | null
  /** an island: the whole of it in view, and beyond its loaded edge — the sea. Without it the area fills the frame, so the edge of what is
   *  loaded is never seen (✗ on the bench: a grey band over London) */
  sea?: boolean
  interactive?: boolean
  onFail?: () => void
  className?: string
}

const STREETS = 13
/** How far from an island its map may be moved: 40 % of its own size, in the sea. */
const around = ([w, s, e, n]: number[]): [number, number, number, number] => [w - (e - w) * 0.4, s - (n - s) * 0.4, e + (e - w) * 0.4, n + (n - s) * 0.4]

/** Telegram's own light or dark (its bridge writes it), else the page's. */
const themeOf = () => {
  const root = document.documentElement
  return (root.getAttribute("data-tg-scheme") ?? (root.classList.contains("dark") ? "dark" : "light")) === "dark" ? "dark" : "light"
}

export function StreetMap({ base, lang, label, box, eye, mark, sea = false, interactive = false, onFail, className }: Props) {
  const place = useRef<HTMLDivElement | null>(null)
  const fail = useRef(onFail)
  useEffect(() => { fail.current = onFail }, [onFail])
  const look = JSON.stringify({ box: box ?? null, eye: eye ?? null, mark: mark ?? null })

  useEffect(() => {
    const el = place.current
    if (!el) return
    let gone = false
    let drop = () => {}
    const failed = (why: unknown) => { if (gone) return; console.warn("[street-map] not drawn:", why); fail.current?.() }
    void (async () => {
      if (!document.createElement("canvas").getContext("webgl2")) return failed("no WebGL")
      const ml = await import("maplibre-gl")
      if (gone) return
      // the library looks for its worker beside its own file; in a bundle that place is another — named here once
      ml.setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href)
      const at = `${window.location.origin}${base}`
      const { box: b, eye: e, mark: m } = JSON.parse(look) as { box: [number, number, number, number] | null; eye: Point | null; mark: Point | null }
      const map = new ml.Map({
        container: el,
        style: `${at}/style.json?${new URLSearchParams({ lang, theme: themeOf(), base: at })}`,
        ...(e ? { center: [e.lon, e.lat] as [number, number], zoom: STREETS } : b ? { bounds: b, fitBoundsOptions: { padding: sea ? 12 : 0 } } : {}),
        ...(b ? { maxBounds: sea ? around(b) : b } : {}), // the library keeps the frame inside it: neither the first look nor a finger leaves the area
        interactive,
        attributionControl: { compact: false },
        fadeDuration: 0,
      })
      drop = () => map.remove()
      let styled = false
      map.once("style.load", () => {
        styled = true
        if (!sea) return
        const water = map.getPaintProperty("water", "fill-color"); if (typeof water === "string" && map.getLayer("background")) map.setPaintProperty("background", "background-color", water)
      })
      if (m) new ml.Marker({ color: getComputedStyle(el).color }).setLngLat([m.lon, m.lat]).addTo(map)
      map.once("load", () => el.setAttribute("data-map", "ready"))
      // no style — the door does not give the map now (its engine is off): nothing to draw, the screen says so itself; a lost tile is only told
      map.on("error", (x) => { if (styled) console.warn("[street-map]", x.error?.message ?? x); else failed(x.error?.message ?? "no style") })
    })().catch(failed)
    return () => { gone = true; drop() }
  }, [base, lang, look, sea, interactive])

  return <div aria-label={label} className={cn("relative overflow-hidden bg-muted text-primary [&_.maplibregl-ctrl-attrib]:bg-background/70! [&_.maplibregl-ctrl-attrib_a]:text-muted-foreground!", className)} data-block="street-map" ref={place} role="img" />
}
