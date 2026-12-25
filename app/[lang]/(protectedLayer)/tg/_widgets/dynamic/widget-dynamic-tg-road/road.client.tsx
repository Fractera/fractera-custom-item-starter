"use client"
// @local — «Дорога» (core step 996-4; Roma, 2026-12-22, the still `8-road.png` agreed): how the person goes, the spare minutes, where the minutes
// come from. Above the three choices — their own usual road, home to work, on their own map: every press is seen in its minutes at once.
// 🔒 Never silently rough: a road counted by a straight line says so and why. Its door — tg/api/road. Bound to this widget.

import { Bike, Briefcase, Car, Check, Footprints, House, Map as MapIcon, RotateCw, Route, Spline, Timer } from "lucide-react"
import { type ReactNode, useEffect, useMemo, useState } from "react"
import type { AppDialogUi } from "@/components/dialog/app-dialog.i18n"
import { StreetMap } from "@/components/maps/street-map.client"
import { TgGroup, TgNote } from "@/components/tg/tg-list.client"
import { TgRowView } from "@/components/tg/tg-row"
import type { TgTone } from "@/components/tg/tg-tone"
import { Spinner } from "@/components/ui/spinner"
import { usualTrip } from "@/lib/maps/road-ends.mjs"
import { mapsHref } from "@/lib/maps/words.mjs"
import { far } from "@/lib/projects/geo.mjs"
import { TgHead } from "../../../_components/tg-head.client"
import { areaAt, type MapArea, type MyPlace, placesDoor } from "../../../_components/tg-places-door.client"
import { type Road, type RoadBy, type RoadCount, roadDoor, type RoadTrip } from "../../../_components/tg-road-door.client"
import { roadBy, roadLine } from "../../../_components/tg-road-line.i18n"
import { fill } from "../../../_libs/words"
import { SpareWindow } from "./spare-window.client"
import type { RoadUi } from "./ui.i18n"

const I = "size-[18px]"
const BY: { key: RoadBy; icon: ReactNode; tone: TgTone }[] = [
  { key: "car", icon: <Car aria-hidden className={I} />, tone: "blue" }, { key: "foot", icon: <Footprints aria-hidden className={I} />, tone: "green" }, { key: "bicycle", icon: <Bike aria-hidden className={I} />, tone: "orange" },
]
const COUNT: { key: RoadCount; icon: ReactNode; tone: TgTone }[] = [
  { key: "streets", icon: <Route aria-hidden className={I} />, tone: "teal" }, { key: "line", icon: <Spline aria-hidden className={I} />, tone: "gray" }, { key: "fixed", icon: <Timer aria-hidden className={I} />, tone: "gray" },
]
const within = (a: MapArea, p: { lat: number; lon: number }) => p.lon >= a.box[0] && p.lon <= a.box[2] && p.lat >= a.box[1] && p.lat <= a.box[3]
const look = (p: MyPlace) => (p.kind === "other" ? "place" : p.kind)

export function TgRoad({ lang, ui, dialogUi }: { lang: string; ui: RoadUi; dialogUi: AppDialogUi }) {
  const [road, setRoad] = useState<Road | null>(null)
  const [data, setData] = useState<{ places: MyPlace[]; areas: MapArea[] } | null>(null)
  const [counted, setCounted] = useState<{ key: string; trip: RoadTrip | null } | null>(null)
  const [failed, setFailed] = useState(false)
  const [open, setOpen] = useState(false)
  const [drawn, setDrawn] = useState(true)
  const [again, setAgain] = useState(0)

  useEffect(() => {
    let live = true
    void Promise.all([roadDoor(lang), placesDoor(lang)]).then(([r, p]) => {
      if (!live) return
      setData({ places: p.places ?? [], areas: p.areas ?? [] })
      if (r.road) setRoad(r.road)
      else setFailed(true)
    })
    return () => { live = false }
  }, [lang])

  const ends = useMemo(() => (data ? usualTrip(data.places) : null), [data])
  // the engine is asked again only when what it counts has changed: the spare minutes are added here
  const key = ends?.to && road ? [ends.from.id, ends.to.id, road.by, road.count].join("/") : null
  useEffect(() => {
    if (!key || !ends?.to || !road) return
    let live = true
    const point = (p: MyPlace) => ({ lat: p.lat, lon: p.lon })
    void roadDoor(lang, { do: "count", from: point(ends.from), to: point(ends.to), ...road }).then((r) => { if (live) setCounted({ key, trip: r.trip ?? null }) })
    return () => { live = false }
  }, [key, again]) // eslint-disable-line react-hooks/exhaustive-deps -- `key` holds everything the engine is asked about; `again` — a press after its silence

  const change = async (patch: Partial<Road>) => {
    if (!road) return
    const was = road
    setRoad({ ...road, ...patch }); setFailed(false)
    const r = await roadDoor(lang, { do: "keep", ...patch })
    if (!r.road) { setRoad(was); setFailed(true) }
  }

  const trip = counted && counted.key === key ? counted.trip : null
  const line = (trip ?? counted?.trip)?.line ?? null // while a new road is counted the old one stays: the map does not jump twice
  const spare = road && trip?.how !== "fixed" ? road.spare : 0
  const minutes = (n: number) => fill(ui.minutes, { n })
  const said = !trip ? ui.counting : trip.how === "fixed" ? ui.byFixed
    : fill(trip.how === "streets" ? (spare ? ui.byStreetsSpare : ui.byStreets) : spare ? ui.byLineSpare : ui.byLine, { m: trip.minutes, s: spare, far: trip.metres === null ? "" : far(trip.metres, lang) })
  const area = ends?.to ? areaAt(data?.areas ?? [], ends.from) : null
  const map = area && ends?.to && drawn && within(area, ends.from) && within(area, ends.to) ? (
    <StreetMap
      base={`/${lang}/tg/api/maps/picture`} box={area.box} className="h-48 w-full" fit={[ends.from, ends.to, ...(line ?? []).map(([lon, lat]) => ({ lat, lon }))]} label={ui.mapOf} lang={lang} line={line}
      onFail={() => setDrawn(false)} pins={[ends.from, ends.to].map((p) => ({ id: p.id, lat: p.lat, lon: p.lon, look: look(p) }))} sea={area.sea} zoom={16}
    />
  ) : null
  const mark = (on: boolean) => (on ? <Check aria-label={ui.chosen} className="size-5 text-primary" /> : <span aria-hidden className="size-5" />)
  const add = (as: "home" | "work") => `/${lang}/tg/maps/places/new?as=${as}`
  const by = roadBy(lang)
  const count = { streets: [ui.streets, ui.streetsHint], line: [ui.line, ui.lineHint], fixed: [ui.fixed, ui.fixedHint] }

  return (
    <div className="flex min-h-dvh flex-col gap-5" data-app-column="" data-block="tg-road">
      <TgHead back={{ href: `/${lang}/tg/maps`, label: ui.back }} line={road ? roadLine(road, lang) : failed ? null : ui.loading} title={ui.title} />
      <div className="flex flex-1 flex-col gap-6 px-3 pb-10" data-block="tg-road-body">
        {failed ? <TgNote>{ui.failed}</TgNote> : null}
        {!road || !data ? null : (
          <>
            {ends?.to ? (
              <TgGroup foot={trip?.why ? <p className="px-4 text-[length:var(--fs-small)] text-muted-foreground leading-normal" data-block="tg-road-why">{ui.why[trip.why]}</p> : null} title={ui.mine}>
                {map}
                <TgRowView
                  hint={said}
                  marks={trip ? <span className="text-[length:var(--fs-h3)] font-semibold text-foreground tabular-nums" data-block="tg-road-all">{minutes(trip.minutes + spare)}</span> : <Spinner className="size-5" />}
                  title={`${ends.from.name} → ${ends.to.name}`}
                />
                {trip?.why === "away" ? <TgRowView divided media={<RotateCw aria-hidden className={I} />} onPress={() => { setCounted(null); setAgain((n) => n + 1) }} title={ui.again} tone="gray" /> : null}
                {trip?.why === "no-area" ? <TgRowView divided href={mapsHref(lang)} media={<MapIcon aria-hidden className={I} />} title={ui.load} tone="green" /> : null}
              </TgGroup>
            ) : (
              <TgGroup title={ui.mine}>
                {ends ? <TgRowView hint={ui.noWorkHint} href={add("work")} media={<Briefcase aria-hidden className={I} />} title={ui.noWork} tone="gray" /> : <TgRowView hint={ui.noHomeHint} href={add("home")} media={<House aria-hidden className={I} />} title={ui.noHome} tone="gray" />}
              </TgGroup>
            )}
            <TgGroup title={ui.how}>
              {BY.map((x, i) => <TgRowView divided={i > 0} key={x.key} marks={mark(road.by === x.key)} media={x.icon} onPress={() => void change({ by: x.key })} pressed={road.by === x.key} title={by[x.key]} tone={x.tone} />)}
            </TgGroup>
            <TgGroup title={ui.spare}>
              <TgRowView aside={road.count === "fixed" ? null : road.spare ? minutes(road.spare) : ui.none} hint={road.count === "fixed" ? ui.eachFixed : ui.eachHint} media={<Timer aria-hidden className={I} />} onPress={() => setOpen(true)} title={ui.each} tone="purple" />
            </TgGroup>
            <TgGroup foot={<p className="px-4 text-[length:var(--fs-small)] text-muted-foreground leading-normal" data-block="tg-road-foot">{ui.foot}</p>} title={ui.count}>
              {COUNT.map((x, i) => <TgRowView divided={i > 0} hint={count[x.key][1]} key={x.key} marks={mark(road.count === x.key)} media={x.icon} onPress={() => void change({ count: x.key })} pressed={road.count === x.key} title={count[x.key][0]} tone={x.tone} />)}
            </TgGroup>
          </>
        )}
      </div>
      {open && road ? <SpareWindow dialogUi={dialogUi} lang={lang} onClose={() => setOpen(false)} onPick={(spareNow) => { setOpen(false); void change({ spare: spareNow }) }} ui={ui} value={road.spare} /> : null}
    </div>
  )
}
