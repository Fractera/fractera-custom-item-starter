"use client"
// @local — «Новое место», the window of the place question (core step 993-9; Roma, Telegram 3426: «Открывается мини приложение где
// пользователь может отредактировать надписи … я хочу добавить но уже уехал … Или нет не надо это запоминать»). Opened by one of the three
// buttons under the answer: `via=here` — the phone's point (Telegram's LocationManager); `via=map` — the map: the kind of place is looked for
// at once around the person (996-2); `via=no` — declined at once. The name is editable; a save or a decline says what happened and closes the
// window by itself. Its doors — `tg/api/place` (`ask`, `save-place`, `use-place`, `decline`) and `tg/api/places` (the places, the search).

import { useSearchParams } from "next/navigation"
import { Suspense, useCallback, useEffect, useRef, useState } from "react"
import { TgGroup } from "@/components/tg/tg-list.client"
import { TgRow } from "@/components/tg/tg-list.client"
import { tgPost } from "@/components/tg/tg-bridge.client"
import { Button } from "@/components/ui/button"
import { InputGroup, InputGroupInput } from "@/components/ui/input-group"
import { Small } from "@/components/ui/typography"
import { FAR_SAVED_M, far, NEAR_SAVED_M, nearSaved } from "@/lib/projects/geo.mjs"
import { addressOf, type Spot, TgPlaceFinder } from "../../../_components/tg-place-finder.client"
import type { PlaceFinderUi } from "../../../_components/tg-place-finder.i18n"
import { type MapArea, type MyPlace, placesDoor } from "../../../_components/tg-places-door.client"
import { fill } from "../../../_libs/words"
import { PickedPlace } from "./pick.client"
import { BIG, type Done, Outcome, PlaceScreen, useNear } from "./shared.client"
import type { PlaceNewUi } from "./ui.i18n"

type Via = "here" | "map" | "no"
type Ask = { id: string; kind: string; title: string | null; state: string }
type Answer = { ok?: boolean; error?: string; ask?: Ask }
type Props = { id: string; lang: string; ui: PlaceNewUi; finderUi: PlaceFinderUi }

async function door(lang: string, body: object): Promise<Answer> {
  try {
    const r = await fetch(`/${lang}/tg/api/place`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
    return (await r.json().catch(() => ({ ok: false, error: String(r.status) }))) as Answer
  } catch {
    return { ok: false, error: "offline" }
  }
}
const viaOf = (): Via => { const v = new URLSearchParams(window.location.search).get("via"); return v === "map" || v === "no" ? v : "here" }

/** `useSearchParams` needs its Suspense boundary: without it the server bails out of the whole page — 500 on «Рома 2», v0.3.317
 *  (the same boundary as `tg-soon.client.tsx`). The fallback is the window's own loading line. */
export function TgPlaceNew(props: Props) {
  return <Suspense fallback={<div className="px-4 pt-6" data-block="tg-place-new-boot"><Small data-block="pn12sm">{props.ui.loading}</Small></div>}><PlaceWindow {...props} /></Suspense>
}

function PlaceWindow({ id, lang, ui, finderUi }: Props) {
  const [via, setVia] = useState<Via | null>(null)
  const [ask, setAsk] = useState<Ask | null>(null)
  const [places, setPlaces] = useState<MyPlace[]>([])
  const [areas, setAreas] = useState<MapArea[]>([])
  // Roma 3458: 2 km first; scrolled to the end of the list — up to 10 km, no further; beyond it — the search over their own places
  const [reach, setReach] = useState(NEAR_SAVED_M)
  // Roma 3461: a place of the list opens its confirm screen (`&pick=<place id>`): the map with it, what it is, one button
  const pick = useSearchParams().get("pick")
  const end = useRef<HTMLDivElement | null>(null)
  const [missing, setMissing] = useState(false)
  const [typed, setTyped] = useState<string | null>(null)
  const [spot, setSpot] = useState<Spot | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<Done | null>(null)
  const near = useNear(places)

  const load = useCallback(async () => {
    setError(null)
    const v = viaOf()
    const [r, mine] = await Promise.all([door(lang, { kind: "ask", ask: id }), v === "no" ? null : placesDoor(lang)])
    if (!r.ok || !r.ask) { if (r.error === "no-ask") setMissing(true); else setError(fill(ui.failed, { reason: r.error ?? "?" })); return }
    setPlaces(mine?.places ?? [])
    setAreas(mine?.areas ?? [])
    setAsk(r.ask)
    setVia(v)
    if (r.ask.state !== "asked" || v !== "no") return
    const d = await door(lang, { kind: "decline", ask: id })
    if (d.ok) setDone({ title: ui.noTitle, line: ui.noLine, mark: "👌" })
    else setError(fill(ui.failed, { reason: d.error ?? "?" }))
  }, [id, lang, ui])
  useEffect(() => { void load() }, [load])
  useEffect(() => { if (!done) return; const t = setTimeout(() => tgPost("web_app_close"), 1800); return () => clearTimeout(t) }, [done])

  const act = async (body: object, said: Done) => {
    setBusy(true)
    setError(null)
    const r = await door(lang, { ask: id, ...body })
    setBusy(false)
    if (r.ok) setDone(said)
    else setError(fill(ui.failed, { reason: r.error ?? "?" }))
  }

  // the end of the list came into view — the circle widens once, to 10 km
  useEffect(() => {
    const el = end.current
    if (!el || reach >= FAR_SAVED_M) return
    const seen = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) setReach(FAR_SAVED_M) })
    seen.observe(el)
    return () => seen.disconnect()
  })

  const matter = ask?.title ?? undefined
  if (done) return <PlaceScreen line={matter} title={ui.title}><Outcome {...done} /></PlaceScreen>
  if (missing) return <PlaceScreen title={ui.title}><Outcome line={ui.noneLine} mark="🤷" title={ui.none} /></PlaceScreen>
  if (!ask || via === null) {
    return (
      <PlaceScreen title={ui.title}>
        <div className="flex flex-col gap-3" data-block="tg-place-new-wait">
          <Small data-block="pn3sm">{error ?? ui.loading}</Small>
          {error ? <Button onClick={() => { void load() }} type="button" variant="secondary">{ui.again}</Button> : null}
        </div>
      </PlaceScreen>
    )
  }
  if (ask.state !== "asked") return <PlaceScreen line={matter} title={ui.title}><Outcome line={ui.doneLine} mark="✅" title={ui.doneTitle} /></PlaceScreen>
  if (via === "no") return <PlaceScreen line={matter} title={ui.title}><Outcome line={error ?? ui.loading} mark="👌" title={ui.noTitle} /></PlaceScreen>

  const from = spot ?? near
  const chosen = pick ? places.find((p) => p.id === pick) ?? null : null
  if (chosen) {
    return <PickedPlace areas={areas} back={`/${lang}/tg/place/${id}?via=${via}`} busy={busy} error={error} lang={lang} mapLabel={fill(finderUi.mapOf, { name: chosen.name })} matter={ask.title ?? ask.kind} onUse={() => void act({ kind: "use-place", place: chosen.id }, { title: fill(ui.usedTitle, { name: chosen.name }), line: ui.usedLine, mark: "📍" })} place={chosen} point={from} ui={ui} />
  }
  // the name: the person's own word, else what was found by words («Leroy Merlin»), else the kind they were asked about — never a street's name
  const kindName = ask.kind.charAt(0).toUpperCase() + ask.kind.slice(1)
  const name = typed ?? (spot?.how === "words" ? spot.name : null) ?? kindName
  const close = nearSaved(places, from, reach, 20)
  const byHome = !spot && Boolean(near?.home) // the phone's point is not known: the list is around the home, and says so
  const save = () => {
    if (!spot || !name.trim()) return
    void act({ kind: "save-place", name: name.trim(), lat: spot.lat, lon: spot.lon, accuracy: spot.accuracy, address: addressOf(spot, name.trim()), source: spot.how === "here" ? "here" : "map" }, { title: fill(ui.savedTitle, { name: name.trim() }), line: ui.savedLine, mark: "📍" })
  }
  return (
    <PlaceScreen
      dock={
        <>
          <InputGroup className="h-11 rounded-[10px]" data-block="tg-place-new-name">
            <InputGroupInput aria-label={ui.name} className="text-base" onChange={(e) => setTyped(e.target.value)} placeholder={ui.nameHint} value={name} />
          </InputGroup>
          <Button className={BIG} data-tg-place-save="" disabled={!spot || !name.trim() || busy} onClick={save} type="button">{close.length ? ui.saveNew : ui.save}</Button>
        </>
      }
      line={matter}
      title={ui.title}
    >
      <TgPlaceFinder areas={areas} lang={lang} near={near} onSpot={setSpot} ownHref={(p) => `/${lang}/tg/place/${id}?via=${via}&pick=${p.id}`} places={places} spot={spot} start={via === "here" ? { here: true } : { words: ask.kind }} ui={finderUi} />
      {close.length ? (
        <TgGroup aside={fill(ui.nearAside, { km: reach / 1000 })} title={byHome ? ui.nearHome : ui.near}>
          {close.map((p, i) => <TgRow aside={byHome && p.m < 1 ? null : far(p.m, lang)} divided={i > 0} href={`/${lang}/tg/place/${id}?via=${via}&pick=${p.id}`} icon="map-pin" key={p.id} title={p.name} tone="blue" />)}
        </TgGroup>
      ) : null}
      {places.length ? <div data-block="tg-place-new-end" ref={end} /> : null}
      {error ? <Small className="px-4 text-destructive" data-block="pn9sm" role="alert">{error}</Small> : null}
    </PlaceScreen>
  )
}
