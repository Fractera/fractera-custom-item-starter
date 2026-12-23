"use client"
// @part street-map — a street map of a loaded area, drawn on the phone from this element's own door: never a byte from outside. Its box, a
// point, or all its pins in view; still by default (a picture in a list), `interactive` — moved and zoomed by fingers, a tap gives its point
// (`onTap`). Pins and a road's line follow their props without drawing the map again. The library (MapLibre) comes only when a map is on the
// screen. A phone that cannot draw it (no WebGL) — nothing is drawn and `onFail` says so: the screen stays whole.
// Core step 996 (Roma, 2026-12-22, Telegram 3666, 3675: his own street maps, no Google face; the stills 3707–3712 and 6–7 of the places).
// The credit «© OpenStreetMap» stays on every map: it is the licence of the data, never a decoration to remove.

import "maplibre-gl/dist/maplibre-gl.css"
import { Briefcase, House, MapPin } from "lucide-react"
import type { GeoJSONSource, Map as MapLibre, Marker } from "maplibre-gl"
import { useEffect, useRef, useState } from "react"
import { TILE } from "@/components/tg/tg-tone"
import { tgPost } from "@/components/tg/tg-bridge.client"
import { cn } from "@/lib/utils"

type Point = { lat: number; lon: number }
export type PinLook = "home" | "work" | "place" | "you" | "stop" | "stop-late" | "stop-done"
/** `quiet` — one of several found, not the chosen one; `text` — the face says it instead of an icon (a stop of the day: its number). */
export type Pin = Point & { id: string; look: PinLook; quiet?: boolean; text?: string }
/** One road among several: the one ahead, the one the person does not make, the one already behind. */
export type RoadLook = "ahead" | "late" | "done"
export type RoadLine = { look: RoadLook; points: [number, number][] }
type Props = {
  /** the door that gives the pieces, from the site's root: `/ru/tg/api/maps/picture` */
  base: string
  lang: string
  /** what a reader hears instead of the picture */
  label: string
  /** west, south, east, north — the whole area in view when no point is given */
  box?: number[] | null
  /** look here, close enough to read the streets; a new point moves the look there */
  eye?: Point | null
  /** how close to `eye`: 13 — a quarter, 16 — a house */
  zoom?: number
  pins?: Pin[]
  /** no `eye`: every one of these points in view, never closer than `zoom` */
  fit?: Point[]
  /** a road: its points, [longitude, latitude] */
  line?: [number, number][] | null
  /** several roads at once, each in its look (the thread of a day) */
  lines?: RoadLine[]
  /** an island: the whole of it in view, and beyond its loaded edge — the sea. Without it the area fills the frame, so the edge of what is
   *  loaded is never seen (✗ on the bench: a grey band over London) */
  sea?: boolean
  interactive?: boolean
  /** where the finger came down, and how close the map was: from afar a tap names a neighbourhood, never a door */
  onTap?: (p: Point, zoom: number) => void
  /** `phone` — it cannot draw at all (no WebGL); `door` — the pieces did not come (the engine is off, no such map): never the phone's fault */
  onFail?: (why: "phone" | "door") => void
  className?: string
}

const STREETS = 13
/** Several roads: each keeps this far to the right of its own direction, so the way there and the way back over one road are both seen. */
const SIDE = 2.6
/** How far from an island its map may be moved: 40 % of its own size, in the sea. */
const around = ([w, s, e, n]: number[]): [number, number, number, number] => [w - (e - w) * 0.4, s - (n - s) * 0.4, e + (e - w) * 0.4, n + (n - s) * 0.4]
/** How far the points stay from the edges: a pin is 32 px, and a low map has no more to give. */
const roomIn = (el: HTMLElement) => Math.min(48, Math.max(28, Math.round(el.clientHeight / 6)))
const boundsOf = (list: Point[]): [number, number, number, number] => [Math.min(...list.map((p) => p.lon)), Math.min(...list.map((p) => p.lat)), Math.max(...list.map((p) => p.lon)), Math.max(...list.map((p) => p.lat))]

/** A token as the map's library reads a colour: it knows rgb and hex, a theme may speak oklch. */
function rgbOf(el: HTMLElement, token: string): string {
  const pen = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true })
  if (!pen) return "#000"
  pen.fillStyle = getComputedStyle(el).getPropertyValue(token).trim() || "#000"
  pen.fillRect(0, 0, 1, 1)
  const [r, g, b] = pen.getImageData(0, 0, 1, 1).data
  return `rgb(${r}, ${g}, ${b})`
}

/** Telegram's own light or dark (its bridge writes it), else the page's. */
const themeOf = () => {
  const root = document.documentElement
  return (root.getAttribute("data-tg-scheme") ?? (root.classList.contains("dark") ? "dark" : "light")) === "dark" ? "dark" : "light"
}

/** The faces of the pins: the map takes a copy of one, so the library may carry it over its canvas and React keeps the originals. */
const FACE = "flex items-center justify-center rounded-full text-(--tg-tile-fg) shadow-md"
const STOP = "size-8 border-2 border-background text-[length:var(--fs-small)] font-semibold tabular-nums"
const FACES: { look: PinLook; className: string; icon: typeof House | null }[] = [
  { look: "home", className: cn(FACE, TILE.green, "size-8 border-2 border-background"), icon: House },
  { look: "work", className: cn(FACE, TILE.orange, "size-8 border-2 border-background"), icon: Briefcase },
  { look: "place", className: cn(FACE, TILE.blue, "size-8 border-2 border-background"), icon: MapPin },
  { look: "stop", className: cn(FACE, TILE.blue, STOP), icon: null },
  { look: "stop-late", className: cn(FACE, TILE.red, STOP), icon: null },
  { look: "stop-done", className: cn(FACE, TILE.gray, STOP), icon: null },
  { look: "you", className: cn(FACE, "size-4 border-2 border-background bg-primary ring-4 ring-primary/25"), icon: null },
]

export function StreetMap({ base, lang, label, box, eye, zoom = STREETS, pins, fit, line, lines, sea = false, interactive = false, onTap, onFail, className }: Props) {
  const place = useRef<HTMLDivElement | null>(null)
  const faces = useRef<HTMLDivElement | null>(null)
  const hands = useRef({ onTap, onFail })
  useEffect(() => { hands.current = { onTap, onFail } }, [onTap, onFail])
  const [drawn, setDrawn] = useState<MapLibre | null>(null)
  const area = JSON.stringify(box ?? null)
  const at = eye ?? (fit?.length === 1 ? fit[0] : null)
  const look = JSON.stringify({ eye: at ? { lat: at.lat, lon: at.lon } : null, zoom, all: !at && fit && fit.length > 1 ? boundsOf(fit) : null })
  const first = useRef(look)
  useEffect(() => { first.current = look }, [look])
  const marks = JSON.stringify(pins ?? [])
  const road = JSON.stringify(line ?? null)
  const roads = JSON.stringify(lines ?? null)

  // the map itself: born once for an area, a language and a way of use
  useEffect(() => {
    const el = place.current
    if (!el) return
    let gone = false
    let drop = () => {}
    const failed = (why: unknown, who: "phone" | "door" = "door") => { if (gone) return; console.warn("[street-map] not drawn:", why); hands.current.onFail?.(who) }
    void (async () => {
      if (!document.createElement("canvas").getContext("webgl2")) return failed("no WebGL", "phone")
      const ml = await import("maplibre-gl")
      if (gone) return
      // the library looks for its worker beside its own file; in a bundle that place is another — named here once
      ml.setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href)
      const door = `${window.location.origin}${base}`
      const b = JSON.parse(area) as [number, number, number, number] | null
      const l = JSON.parse(first.current) as { eye: Point | null; zoom: number; all: [number, number, number, number] | null }
      const map = new ml.Map({
        container: el,
        style: `${door}/style.json?${new URLSearchParams({ lang, theme: themeOf(), base: door })}`,
        ...(l.eye ? { center: [l.eye.lon, l.eye.lat] as [number, number], zoom: l.zoom } : l.all ? { bounds: l.all, fitBoundsOptions: { padding: roomIn(el), maxZoom: l.zoom } } : b ? { bounds: b, fitBoundsOptions: { padding: sea ? 12 : 0 } } : {}),
        ...(b ? { maxBounds: sea ? around(b) : b } : {}), // the library keeps the frame inside it: neither the first look nor a finger leaves the area
        interactive,
        dragRotate: false,
        pitchWithRotate: false,
        attributionControl: { compact: false },
        fadeDuration: 0,
      })
      map.touchZoomRotate.disableRotation()
      drop = () => { setDrawn(null); map.remove() }
      let styled = false
      map.once("style.load", () => {
        styled = true
        setDrawn(map)
        if (!sea) return
        const water = map.getPaintProperty("water", "fill-color"); if (typeof water === "string" && map.getLayer("background")) map.setPaintProperty("background", "background-color", water)
      })
      map.on("click", (e) => hands.current.onTap?.({ lat: e.lngLat.lat, lon: e.lngLat.lng }, map.getZoom()))
      map.once("load", () => el.setAttribute("data-map", "ready"))
      // no style — the door does not give the map now (its engine is off): nothing to draw, the screen says so itself; a lost tile is only told
      map.on("error", (x) => { if (styled) console.warn("[street-map]", x.error?.message ?? x); else failed(x.error?.message ?? "no style") })
    })().catch((why) => failed(why))
    return () => { gone = true; el.removeAttribute("data-map"); drop() }
  }, [base, lang, area, sea, interactive])

  // a finger that moves the map up or down would fold the whole Mini App: Telegram is asked to leave it to the map (its Mini Apps 7.7)
  useEffect(() => {
    if (!interactive) return
    tgPost("web_app_setup_swipe_behavior", { allow_vertical_swipe: false })
    return () => tgPost("web_app_setup_swipe_behavior", { allow_vertical_swipe: true })
  }, [interactive])

  // a new place to look at: the same map goes there
  const seen = useRef(look)
  useEffect(() => {
    if (!drawn || seen.current === look) return
    seen.current = look
    const l = JSON.parse(look) as { eye: Point | null; zoom: number; all: [number, number, number, number] | null }
    if (l.eye) drawn.easeTo({ center: [l.eye.lon, l.eye.lat], zoom: Math.max(drawn.getZoom(), l.zoom), duration: 350 })
    else if (l.all) drawn.fitBounds(l.all, { padding: roomIn(drawn.getContainer()), maxZoom: l.zoom, duration: 350 })
  }, [drawn, look])

  useEffect(() => {
    if (!drawn) return
    let list: Marker[] = []
    let gone = false
    void import("maplibre-gl").then((ml) => {
      if (gone) return
      list = (JSON.parse(marks) as Pin[]).flatMap((p) => {
        const face = faces.current?.querySelector(`[data-face="${p.look}"]`)?.cloneNode(true) as HTMLElement | undefined
        if (!face) return []
        face.setAttribute("data-pin", p.id)
        if (p.quiet) face.style.opacity = "0.55"
        if (p.text) face.textContent = p.text
        const holder = document.createElement("div") // the library writes its own transform and opacity on the element it is given
        holder.append(face)
        return [new ml.Marker({ element: holder }).setLngLat([p.lon, p.lat]).addTo(drawn)]
      })
    })
    return () => { gone = true; for (const m of list) m.remove() }
  }, [drawn, marks])

  useEffect(() => {
    if (!drawn) return
    const points = JSON.parse(road) as [number, number][] | null
    const data = { type: "Feature" as const, properties: {}, geometry: { type: "LineString" as const, coordinates: points ?? [] } }
    const was = drawn.getSource("road") as GeoJSONSource | undefined
    if (was) { was.setData(data); return }
    if (!points) return
    const color = getComputedStyle(place.current as HTMLElement).color
    drawn.addSource("road", { type: "geojson", data })
    drawn.addLayer({ id: "road", type: "line", source: "road", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": color, "line-width": 5, "line-opacity": 0.9 } })
  }, [drawn, road])

  useEffect(() => {
    if (!drawn) return
    const list = JSON.parse(roads) as RoadLine[] | null
    const data = { type: "FeatureCollection" as const, features: (list ?? []).map((r) => ({ type: "Feature" as const, properties: { look: r.look }, geometry: { type: "LineString" as const, coordinates: r.points } })) }
    const was = drawn.getSource("roads") as GeoJSONSource | undefined
    if (was) { was.setData(data); return }
    if (!list) return
    const el = place.current as HTMLElement
    const layout = { "line-cap": "round" as const, "line-join": "round" as const }
    drawn.addSource("roads", { type: "geojson", data })
    drawn.addLayer({ id: "roads-under", type: "line", source: "roads", layout, paint: { "line-color": rgbOf(el, "--background"), "line-width": 8, "line-opacity": 0.85, "line-offset": SIDE } })
    const draw = (look: RoadLook, color: string, more: object = {}) => drawn.addLayer({ id: `roads-${look}`, type: "line", source: "roads", filter: ["==", ["get", "look"], look], layout, paint: { "line-color": color, "line-width": 4, "line-offset": SIDE, ...more } })
    draw("done", rgbOf(el, "--tg-tile-gray"))
    draw("ahead", rgbOf(el, "--tg-tile-blue"))
    draw("late", rgbOf(el, "--tg-tile-red"), { "line-dasharray": [1.6, 1.3] })
  }, [drawn, roads])

  return (
    <>
      <div aria-label={label} className={cn("relative overflow-hidden bg-muted text-primary [&_.maplibregl-ctrl-attrib]:bg-background/70! [&_.maplibregl-ctrl-attrib_a]:text-muted-foreground!", className)} data-block="street-map" ref={place} role="img" />
      <div data-block="street-map-faces" hidden ref={faces}>
        {FACES.map(({ look: kind, className: face, icon: Icon }) => <span className={face} data-face={kind} key={kind}>{Icon ? <Icon aria-hidden className="size-4" /> : null}</span>)}
      </div>
    </>
  )
}
