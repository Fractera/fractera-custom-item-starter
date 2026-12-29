"use client"
// @local — one of the person's places, before the matter takes it (core step 993-9; Roma 3461: «карта с ним, что это, одна кнопка»; 996-2: the real
// map). Nothing new is written. Bound to this widget.

import { useState } from "react"
import { StreetMap } from "@/components/maps/street-map.client"
import { TgGroup, TgNote, TgRow } from "@/components/tg/tg-list.client"
import { Button } from "@/components/ui/button"
import { Small } from "@/components/ui/typography"
import { theClock } from "@/lib/clock-window.mjs"
import { distanceM, far } from "@/lib/projects/geo.mjs"
import { areaAt, type MapArea, type MyPlace } from "../../../_components/tg-places-door.client"
import { fill } from "../../../_libs/words"
import { BIG, PlaceScreen } from "./shared.client"
import type { PlaceNewUi } from "./ui.i18n"

const dayOf = (unix: number, lang: string) => (unix ? theClock().say(unix * 1000, lang, { day: "numeric", month: "long", year: "numeric" }) : "—")

type Props = { place: MyPlace; areas: MapArea[]; point: { lat: number; lon: number } | null; lang: string; ui: PlaceNewUi; matter: string; back: string; busy: boolean; error: string | null; mapLabel: string; onUse: () => void }

export function PickedPlace({ place, areas, point, lang, ui, matter, back, busy, error, mapLabel, onUse }: Props) {
  const [drawn, setDrawn] = useState(true)
  const area = areaAt(areas, place)
  const inside = area && place.lon >= area.box[0] && place.lon <= area.box[2] && place.lat >= area.box[1] && place.lat <= area.box[3]
  const m = point ? far(distanceM(point, place), lang) : null
  return (
    <PlaceScreen back={{ href: back, label: ui.title }} dock={<Button className={BIG} data-tg-place-use="" disabled={busy} onClick={onUse} type="button">{ui.pickUse}</Button>} line={place.address ?? undefined} title={place.name}>
      <TgGroup title={ui.pickPlace}>
        {area && inside && drawn ? <StreetMap base={`/${lang}/tg/api/maps/picture`} box={area.box} className="h-56 w-full" eye={place} label={mapLabel} lang={lang} onFail={() => setDrawn(false)} pins={[{ id: place.id, lat: place.lat, lon: place.lon, look: place.kind === "other" ? "place" : place.kind }]} sea={area.sea} zoom={15} /> : null}
        {m ? <TgRow aside={m} title={ui.pickDistance} /> : null}
        <TgRow aside={dayOf(place.at, lang)} divided={Boolean(m)} title={ui.pickSaved} />
      </TgGroup>
      <TgNote>{fill(ui.pickNote, { matter })}</TgNote>
      {error ? <Small className="px-4 text-destructive" data-block="pn11sm" role="alert">{error}</Small> : null}
    </PlaceScreen>
  )
}
