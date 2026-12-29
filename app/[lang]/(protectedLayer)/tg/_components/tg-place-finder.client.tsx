"use client"
// @local — one way to show a place to the Mini App, for every window that needs one (core step 996-2; Roma, 2026-12-22, the still `7-add.png`
// agreed; 3440: «любой клик на эту карту возвращает … координату»): words, a finger on his own street map, or the phone's point. The person's own
// places answer first, then what they once told (1010, `tg-told.client.tsx`), then the map. Nothing is chosen for them unless it is the only sure one. The choice belongs to the window that opened
// it (`spot`), and so do the name and the button. Its door — tg-places-door.client.ts. Bound to the /tg branch.

import { Briefcase, Check, House, LocateFixed, Map as MapIcon, MapPin, Search, X } from "lucide-react"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { type Pin, StreetMap } from "@/components/maps/street-map.client"
import { TgGroup, TgNote } from "@/components/tg/tg-list.client"
import { TgRowView } from "@/components/tg/tg-row"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"
import { Spinner } from "@/components/ui/spinner"
import { useClock } from "@/lib/clock.client"
import { mapsHref } from "@/lib/maps/words.mjs"
import { far, findSaved } from "@/lib/projects/geo.mjs"
import { fill } from "../_libs/words"
import { currentPoint } from "./tg-location.client"
import { TgLocationSettings } from "./tg-location-settings.client"
import type { PlaceFinderUi } from "./tg-place-finder.i18n"
import { areaAt, type MapArea, type MyPlace, type PlacesAnswer, placesDoor } from "./tg-places-door.client"
import { TgTold } from "./tg-told.client"

type Point = { lat: number; lon: number }
/** The chosen point: how it came, what stands there (`null` — not known yet, or nothing), how far that is, how sure the phone was. */
export type Spot = Point & { how: "words" | "tap" | "here"; name: string | null; address: string | null; away: number | null; accuracy: number | null }
/** What to keep as the address of a place under this name: a name of the person's own («Дом») takes what stands there with it. */
export const addressOf = (s: Spot, name: string) => (s.name && s.name !== name ? [s.name, s.address].filter(Boolean).join(", ") : s.address)
type Props = {
  lang: string; ui: PlaceFinderUi; areas: MapArea[]; places: MyPlace[]
  /** where to look first: the person's point, else their home */
  near: Point | null
  spot: Spot | null
  onSpot: (s: Spot | null) => void
  /** where a row of the person's own place leads; none — their places are not offered here */
  ownHref?: (p: MyPlace) => string
  /** `here` — the phone's point is asked at once; words — they are looked for at once */
  start?: { here?: boolean; words?: string }
  /** what the chosen point is to the person: its pin looks so */
  look?: keyof typeof ICON
}
/** From closer than this a tap is a door; from farther the map comes closer first, and the next tap corrects it. */
const CLOSE = 14
const ICON = { home: House, work: Briefcase, place: MapPin } as const
const TONE = { home: "green", work: "orange", place: "blue" } as const
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

export function TgPlaceFinder({ lang, ui, areas, places, near, spot, onSpot, ownHref, start, look: mark = "place" }: Props) {
  useClock() // its hours are drawn again when the clock is changed
  const [words, setWords] = useState(start?.words ?? "")
  const [answer, setAnswer] = useState<PlacesAnswer | null>(null)
  const [busy, setBusy] = useState(false)
  const [phone, setPhone] = useState<"wait" | "denied" | "unavailable" | null>(null)
  const [undrawn, setUndrawn] = useState<"phone" | "door" | null>(null)
  const [eye, setEye] = useState<Point | null>(null) // where the map looks: a choice moves it, a finger does not
  const turn = useRef(0)
  const byEnter = useRef(false) // these very words were asked by the key: the pause after them asks nothing twice
  const by = useRef(near)
  useEffect(() => { by.current = near }, [near])
  const found = useMemo(() => answer?.found ?? [], [answer])

  /** What stands at this point — the name and the address come after the pin, and only to the point still chosen. */
  const name = useCallback(async (s: Spot) => {
    const my = ++turn.current
    onSpot(s)
    const r = await placesDoor(lang, { do: "at", point: { lat: s.lat, lon: s.lon } })
    if (my !== turn.current) return
    const f = r.found?.[0]
    if (f) onSpot({ ...s, name: f.name, address: f.address, away: f.away })
  }, [lang, onSpot])
  const pick = useCallback((f: Point & { name: string; address: string | null }) => { turn.current++; setEye({ lat: f.lat, lon: f.lon }); onSpot({ lat: f.lat, lon: f.lon, how: "words", name: f.name, address: f.address, away: null, accuracy: null }) }, [onSpot])

  const look = useCallback(async (v: string) => {
    const my = ++turn.current
    setBusy(true)
    const r = await placesDoor(lang, { do: "find", words: v, near: by.current })
    if (my !== turn.current) return
    setBusy(false)
    setAnswer(r)
    setEye(null)
    // the only sure one is taken for them: one row, or one of exactly these words — five «Аптека» are a question, never an answer
    const all = r.found ?? []
    const sure = all.length === 1 ? all : all.filter((f) => same(f.name, v))
    if (sure.length === 1 && !sure[0].guess) pick(sure[0])
    else onSpot(null)
  }, [lang, onSpot, pick])
  // a pause in the typing is the question, never a letter at a time
  useEffect(() => { if (words.trim().length < 2) return; const t = setTimeout(() => { if (!byEnter.current) void look(words) }, 500); return () => clearTimeout(t) }, [words, look])
  const type = (v: string) => { byEnter.current = false; setWords(v); if (v.trim().length < 2) { turn.current++; setAnswer(null); setBusy(false) } }

  const here = useCallback(async () => {
    setPhone("wait")
    const p = await currentPoint()
    if (typeof p === "string") { setPhone(p === "denied" ? "denied" : "unavailable"); return }
    setPhone(null); setWords(""); setAnswer(null); setEye({ lat: p.lat, lon: p.lon })
    void name({ lat: p.lat, lon: p.lon, how: "here", name: null, address: null, away: null, accuracy: p.accuracy })
  }, [name])
  const asked = useRef(false)
  useEffect(() => { if (!start?.here || asked.current) return; asked.current = true; void here() }, [start?.here, here])

  const mine = ownHref && words.trim().length > 1 ? findSaved(places, words, near).slice(0, 5) : []
  const area = areaAt(areas, spot ?? found[0] ?? near)
  const listed = found.length > 0 && spot?.how !== "here"
  const several = listed && found.length > 1 // the map stands above a long list, or the thumb's panel hides it
  const Mark = ICON[mark]
  const pins: Pin[] = [
    ...(listed ? found.map((f, i) => ({ id: `f${i}`, lat: f.lat, lon: f.lon, look: "place" as const, quiet: Boolean(spot) })) : []),
    ...(spot ? [{ id: "spot", lat: spot.lat, lon: spot.lon, look: mark }] : []),
  ]
  const why = answer && !found.length ? (answer.reason === "away" ? ui.why[answer.away === "none" ? "none" : "silent"] : answer.reason === "no-area" ? (answer.area ? fill(ui.why["no-area-named"], { name: answer.area }) : ui.why["no-area"]) : ui.why[answer.reason ?? "not-found"]) : null
  const told = answer?.told ?? []
  const instead = told.length > 0 && answer?.reason === "not-found" // the map has no such place, and their own words answer
  const engine = answer?.reason !== "away" // it is off or absent, and the line above says so: a map to load or a phone to blame would be a second, wrong reason
  const map = area && !undrawn ? (
    <StreetMap base={`/${lang}/tg/api/maps/picture`} box={area.box} className="h-72 w-full" eye={eye ?? (listed ? null : near ?? area.eye)} fit={!eye && listed ? found : undefined} interactive label={fill(ui.mapOf, { name: area.name })} lang={lang} onFail={setUndrawn} onTap={(p, z) => { if (z < CLOSE) setEye(p); void name({ ...p, how: "tap", name: null, address: null, away: null, accuracy: null }) }} pins={pins} sea={area.sea} zoom={eye ? 16 : 14} />
  ) : null

  return (
    <>
      <InputGroup className="h-12 rounded-xl border-0 bg-[var(--tg-card)] px-1 shadow-none" data-block="tg-place-field">
        <InputGroupAddon><Search aria-hidden className="size-5" /></InputGroupAddon>
        <InputGroupInput aria-label={ui.field} className="text-[length:var(--fs-body)] md:text-[length:var(--fs-body)]" enterKeyHint="search" onChange={(e) => type(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && words.trim().length > 1) { byEnter.current = true; void look(words) } }} placeholder={ui.field} value={words} />
        {words ? <InputGroupAddon align="inline-end"><InputGroupButton aria-label={ui.clear} onClick={() => { type(""); onSpot(null) }} size="icon-sm"><X aria-hidden /></InputGroupButton></InputGroupAddon> : null}
      </InputGroup>
      {mine.length && ownHref ? (
        <TgGroup title={ui.own}>
          {mine.map((p, i) => <TgRowView aside={p.m === null ? null : far(p.m, lang)} divided={i > 0} hint={p.address} href={ownHref(p)} key={p.id} media={<MapPin aria-hidden className="size-[18px]" />} title={p.name} tone="blue" />)}
        </TgGroup>
      ) : null}
      {words || spot?.how === "here" ? null : (
        <TgGroup>
          <TgRowView hint={phone === "wait" ? ui.hereWait : ui.hereHint} media={phone === "wait" ? <Spinner className="size-[18px]" /> : <LocateFixed aria-hidden className="size-[18px]" />} onPress={() => { if (phone !== "wait") void here() }} title={ui.here} tone="pink" />
        </TgGroup>
      )}
      {phone === "denied" || phone === "unavailable" ? (
        <div className="flex flex-col items-start gap-2.5 px-4" data-block="tg-place-phone" role="alert">
          <p className="text-[length:var(--fs-small)] text-muted-foreground leading-normal" data-block="tg-place-phone-text">{phone === "denied" ? ui.denied : ui.unavailable}</p>
          {phone === "denied" ? <TgLocationSettings className="text-[length:var(--fs-body)]" label={ui.settings} /> : null}
        </div>
      ) : null}
      {busy && !answer ? <TgNote><span className="flex items-center gap-2.5" data-block="tg-place-searching"><Spinner className="size-4" />{ui.searching}</span></TgNote> : null}
      {told.length ? <TgTold chosen={(p) => spot?.how === "words" && spot.lat === p.lat && spot.lon === p.lon} chosenLabel={ui.chosen} lang={lang} line={instead ? (area ? fill(ui.toldInstead, { name: area.name }) : ui.toldBare) : null} onPick={pick} title={ui.told} told={told} /> : null}
      {why && !instead ? <TgNote>{why}</TgNote> : null}
      {map || spot || listed ? (
        <TgGroup title={listed ? (found.some((f) => f.guess) ? ui.guess : ui.found) : ui.onMap}>
          {several ? map : null}
          {listed ? found.map((f, i) => {
            const on = spot?.how === "words" && spot.lat === f.lat && spot.lon === f.lon
            return <TgRowView divided={i > 0} hint={f.address} key={`${f.lat},${f.lon}`} marks={on ? <Check aria-label={ui.chosen} className="size-5 text-primary" /> : <span aria-hidden className="size-5" />} media={<MapPin aria-hidden className="size-[18px]" />} onPress={() => pick(f)} pressed={on} title={f.name} tone={on || !spot ? "blue" : "gray"} />
          }) : null}
          {spot && spot.how !== "words" ? <TgRowView divided={listed} hint={spot.how === "here" ? (spot.accuracy && spot.accuracy >= 1 ? fill(ui.hereGot, { m: Math.round(spot.accuracy) }) : ui.hereBare) : spot.name ? [spot.away ? fill(ui.awayFrom, { m: far(spot.away, lang) }) : null, spot.address].filter(Boolean).join(", ") || null : ui.noAddress} marks={<Check aria-label={ui.chosen} className="size-5 text-primary" />} media={spot.how === "here" ? <LocateFixed aria-hidden className="size-[18px]" /> : <Mark aria-hidden className="size-[18px]" />} title={spot.name ?? ui.point} tone={spot.how === "here" ? "pink" : TONE[mark]} /> : null}
          {several ? null : map}
        </TgGroup>
      ) : null}
      {map ? <TgNote>{spot ? ui.fix : listed ? ui.choose : ui.tap}</TgNote> : null}
      {!engine ? null : areas.length ? (undrawn ? <TgNote>{undrawn === "phone" ? ui.notDrawn : ui.notGiven}</TgNote> : null) : <TgNote>{ui.noMap}</TgNote>}
      {(engine && !areas.length) || answer?.reason === "no-area" ? <TgGroup><TgRowView hint={answer?.area ?? null} href={mapsHref(lang, answer?.area ?? undefined)} media={<MapIcon aria-hidden className="size-[18px]" />} title={ui.load} tone="green" /></TgGroup> : null}
    </>
  )
}
