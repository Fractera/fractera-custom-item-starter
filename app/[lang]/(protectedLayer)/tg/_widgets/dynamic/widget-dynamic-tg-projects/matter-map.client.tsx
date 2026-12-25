"use client"
// @local — the map of a matter (core step 1011-11; Roma, 2026-12-24, Telegram 4293: «а карта это просто карта как отдельное приложение»): the places of its events, numbered in their order, on the person's own
// street map; under it each of them with its day and hour, and the way to the map of that day, where the roads and «when to leave» are counted. A place with no point is named without a number. Bound to this widget.

import { Map as MapIcon, MapPinOff, Route } from "lucide-react"
import { useState } from "react"
import { StreetMap } from "@/components/maps/street-map.client"
import { TgGroup } from "@/components/tg/tg-list.client"
import { TgRowView } from "@/components/tg/tg-row"
import { EmptyState } from "@/components/ui/empty-state"
import { Skeleton } from "@/components/ui/skeleton"
import { dayWords } from "@/lib/day-words.mjs"
import { mapsHref } from "@/lib/maps/words.mjs"
import { areaOf, useGround, within } from "../../../_components/tg-ground.client"
import { googleMapsUrl, openOutside } from "../../../_components/tg-location.client"
import { fill } from "../../../_libs/words"
import type { MatterEvent, MatterPaper } from "./matter-door.client"
import { dayLong, hoursOf } from "./matter-paper.client"
import type { TreeUi } from "./ui.i18n"

const I = "size-[18px]"
type Stop = { event: MatterEvent; name: string; lat: number; lon: number; n: number }

function Picture({ stops, lang, ui }: { stops: Stop[]; lang: string; ui: TreeUi["chat"]["sides"] }) {
  const ground = useGround(lang)
  const [drawn, setDrawn] = useState(true)
  if (!ground) return <Skeleton className="h-[46dvh] w-full rounded-none" />
  const area = areaOf(ground.areas, stops)
  if (!area) return <TgRowView hint={ui.loadHint} href={mapsHref(lang)} media={<MapIcon aria-hidden className={I} />} title={ui.load} tone="green" />
  const seen = stops.filter((s) => within(area, s))
  return drawn ? (
    <div data-block="tg-matter-map-picture" data-pins={seen.length}>
      <StreetMap
        base={`/${lang}/tg/api/maps/picture`} box={area.box} className="h-[46dvh] w-full" interactive label={ui.map} lang={lang} onFail={() => setDrawn(false)} sea={area.sea} zoom={15}
        pins={seen.map((s) => ({ id: s.event.id, lat: s.lat, lon: s.lon, look: s.event.done ? "stop-done" as const : "stop" as const, text: String(s.n) }))}
        {...(seen.length === 1 ? { eye: { lat: seen[0].lat, lon: seen[0].lon } } : { fit: seen.map(({ lat, lon }) => ({ lat, lon })) })}
      />
    </div>
  ) : null
}

export function MatterMapSide({ paper, lang, ui }: { paper: MatterPaper | null; lang: string; ui: TreeUi["chat"]["sides"] }) {
  if (!paper) return <Skeleton className="h-[46dvh] w-full rounded-xl" />
  const placed = paper.events.filter((e) => e.place), stops: Stop[] = placed.flatMap((e) => (e.place && e.place.lat !== null && e.place.lon !== null ? [{ event: e, name: e.place.name, lat: e.place.lat, lon: e.place.lon, n: 0 }] : [])).map((s, i) => ({ ...s, n: i + 1 }))
  const off = placed.filter((e) => !stops.some((s) => s.event.id === e.id)), days = [...new Set(stops.map((s) => s.event.day).filter((d): d is string => d !== null && d >= paper.today))]
  // the hour first: a long title may be cut by the screen, the hour never
  const said = (e: MatterEvent) => [[e.day ? dayWords(e.day, paper.today, lang) : null, hoursOf(e)].filter(Boolean).join(", "), e.title].filter(Boolean).join(" · ")
  if (!placed.length) return <div className="flex flex-1 flex-col pb-10" data-block="tg-matter-map" data-stops="0"><EmptyState data-block="mm1em" hint={ui.noPlacesHint} title={ui.noPlaces} /></div>
  return (
    <div className="flex flex-1 flex-col gap-6 pb-10" data-block="tg-matter-map" data-stops={stops.length}>
      <TgGroup foot={stops.length ? <p className="px-4 text-[length:var(--fs-small)] text-muted-foreground leading-normal" data-block="mm2ft">{ui.google}</p> : null}>
        {stops.length ? <Picture lang={lang} stops={stops} ui={ui} /> : null}
        {stops.map((s) => <TgRowView divided hint={said(s.event)} key={s.event.id} media={<span className="font-semibold tabular-nums">{s.n}</span>} onPress={() => openOutside(googleMapsUrl(s.lat, s.lon))} title={s.name} tone={s.event.done ? "gray" : "blue"} />)}
        {off.map((e) => <TgRowView divided hint={`${said(e)}. ${ui.noPoint}`} key={e.id} media={<MapPinOff aria-hidden className={I} />} title={e.place?.name ?? ""} tone="gray" />)}
      </TgGroup>
      {days.length ? <TgGroup title={ui.roads}>{days.map((d, i) => <TgRowView divided={i > 0} href={`/${lang}/tg/plan?day=${d}&side=map`} key={d} media={<Route aria-hidden className={I} />} title={fill(ui.dayMap, { d: dayLong(d, lang) })} tone="green" />)}</TgGroup> : null}
    </div>
  )
}
