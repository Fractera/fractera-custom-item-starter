"use client"
// @local — «Что карты знают о тебе» of «Карты» (core step 996; the still `5-maps.png` Roma agreed): the ways to «Мои места» and to «Дорога», each
// with what stands there now. Before the first map the group is there only for a person who keeps places already. Bound to this widget.

import { MapPin, Route } from "lucide-react"
import { useEffect, useState } from "react"
import { TgGroup } from "@/components/tg/tg-list.client"
import { TgRowView } from "@/components/tg/tg-row"
import { type MyPlace, placesDoor } from "../../../_components/tg-places-door.client"
import { type Road, roadDoor } from "../../../_components/tg-road-door.client"
import { roadLine } from "../../../_components/tg-road-line.i18n"
import { fill, plural } from "../../../_libs/words"
import type { MapsUi } from "./ui.i18n"

/** «Дом, работа и ещё 4» — what the person keeps, in one line. */
function placesLine(places: MyPlace[], ui: MapsUi, lang: string): string {
  const names = (["home", "work"] as const).filter((k) => places.some((p) => p.kind === k)).map((k) => ui[k])
  const rest = places.filter((p) => p.kind === "other").length
  if (!places.length) return ui.placesNone
  if (!names.length) return plural(ui.placesCount, rest, lang)
  const line = new Intl.ListFormat(lang, { type: "conjunction" }).format([...names, ...(rest ? [fill(ui.more, { n: rest })] : [])])
  return line.charAt(0).toLocaleUpperCase(lang) + line.slice(1)
}

export function AboutYou({ lang, ui, always }: { lang: string; ui: MapsUi; always: boolean }) {
  const [now, setNow] = useState<{ places: MyPlace[]; road: Road | null } | null>(null)
  useEffect(() => {
    let live = true
    void Promise.all([placesDoor(lang), roadDoor(lang)]).then(([p, r]) => { if (live) setNow({ places: p.places ?? [], road: r.road ?? null }) })
    return () => { live = false }
  }, [lang])
  if (!always && !now?.places.length) return null
  const wait = "\u00a0" // the line keeps its height until its words come
  return (
    <TgGroup title={ui.about}>
      <TgRowView hint={now ? placesLine(now.places, ui, lang) : wait} href={`/${lang}/tg/maps/places`} media={<MapPin aria-hidden className="size-[18px]" />} title={ui.places} tone="blue" />
      <TgRowView divided hint={now?.road ? roadLine(now.road, lang) : wait} href={`/${lang}/tg/maps/road`} media={<Route aria-hidden className="size-[18px]" />} title={ui.road} tone="teal" />
    </TgGroup>
  )
}
