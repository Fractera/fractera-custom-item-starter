"use client"
// @local — «Новое место» from «Мои места» (core step 996-2; Roma, 2026-12-22, the still `7-add.png`; 3826: «настройках тех трёх экранов»): words, a
// finger on the map or the phone, a name of the person's own, one blue button. `?as=home|work` — the row that opened it says what the place is
// to them. Its door — tg/api/places. Bound to this widget.

import { useRouter, useSearchParams } from "next/navigation"
import { Suspense, useEffect, useState } from "react"
import { TgNote } from "@/components/tg/tg-list.client"
import { Button } from "@/components/ui/button"
import { InputGroup, InputGroupInput } from "@/components/ui/input-group"
import { Small } from "@/components/ui/typography"
import { addressOf, type Spot, TgPlaceFinder } from "../../../_components/tg-place-finder.client"
import type { PlaceFinderUi } from "../../../_components/tg-place-finder.i18n"
import { type MapArea, type MyPlace, placesDoor } from "../../../_components/tg-places-door.client"
import { fill } from "../../../_libs/words"
import { BIG, PlaceScreen, useNear } from "./shared.client"
import type { PlaceNewUi } from "./ui.i18n"

type Props = { lang: string; ui: PlaceNewUi; finderUi: PlaceFinderUi }

export function TgPlaceAdd(props: Props) {
  return <Suspense fallback={<div className="px-4 pt-6" data-block="tg-place-add-boot"><Small data-block="pa1sm">{props.ui.loading}</Small></div>}><AddWindow {...props} /></Suspense>
}

function AddWindow({ lang, ui, finderUi }: Props) {
  const asked = useSearchParams().get("as")
  const kind = asked === "home" || asked === "work" ? asked : "other"
  const router = useRouter()
  const [data, setData] = useState<{ places: MyPlace[]; areas: MapArea[] } | null>(null)
  const [spot, setSpot] = useState<Spot | null>(null)
  const [typed, setTyped] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const near = useNear(data?.places ?? [])
  const list = `/${lang}/tg/maps/places`

  useEffect(() => {
    let live = true
    void placesDoor(lang).then((r) => { if (!live) return; setData({ places: r.places ?? [], areas: r.areas ?? [] }); if (!r.ok) setError(fill(ui.failed, { reason: r.error ?? "?" })) })
    return () => { live = false }
  }, [lang, ui])

  // the person's own word for the place wins; until they write one — what the row said («Дом»), else what stands there
  const name = typed ?? (kind === "other" ? spot?.name ?? "" : ui.kinds[kind])
  const save = async () => {
    if (!spot || !name.trim()) return
    setBusy(true); setError(null)
    const r = await placesDoor(lang, { do: "add", name: name.trim(), lat: spot.lat, lon: spot.lon, kind, address: addressOf(spot, name.trim()), source: spot.how === "here" ? "here" : "map" })
    if (r.ok) { router.push(list); return }
    setBusy(false)
    setError(fill(ui.failed, { reason: r.error ?? "?" }))
  }

  return (
    <PlaceScreen
      back={{ href: list, label: ui.list }}
      dock={
        <>
          {spot ? (
            <InputGroup className="h-11 rounded-[10px]" data-block="tg-place-add-name">
              <InputGroupInput aria-label={ui.name} className="text-base" onChange={(e) => setTyped(e.target.value)} placeholder={ui.nameHint} value={name} />
            </InputGroup>
          ) : null}
          <Button className={BIG} data-tg-place-save="" disabled={!spot || !name.trim() || busy} onClick={() => void save()} type="button">{ui.keep[kind]}</Button>
        </>
      }
      line={ui.line}
      title={ui.titles[kind]}
    >
      {data ? <TgPlaceFinder areas={data.areas} lang={lang} near={near} onSpot={setSpot} ownHref={(p) => `${list}?open=${p.id}`} look={kind === "other" ? "place" : kind} places={data.places} spot={spot} ui={finderUi} /> : <TgNote>{ui.loading}</TgNote>}
      {error ? <Small className="px-4 text-destructive" data-block="pa2sm" role="alert">{error}</Small> : null}
    </PlaceScreen>
  )
}
