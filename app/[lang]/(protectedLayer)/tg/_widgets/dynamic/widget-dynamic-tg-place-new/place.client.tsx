"use client"
// @local — «Новое место», the window of the place question (core step 993-9; Roma, Telegram 3426: «Открывается мини приложение где
// пользователь может отредактировать надписи … я хочу добавить но уже уехал … Или нет не надо это запоминать»; 3440: «вместо карты
// показываем картинку заглушку и любой клик на эту карту возвращает одно и ту же координату»). Opened by one of the three buttons under the
// answer: `via=here` — the phone's point (Telegram's LocationManager); `via=map` — a point from the map, today a STUB of Geochron's door
// «место»; `via=no` — declined at once. The name is editable; a save or a decline says what happened and closes the window by itself.
// Bound to this screen only: its door is `tg/api/place` (kinds `ask`, `save-place`, `decline`). Drawn in the Mini App's own set (Roma 3447:
// «ты не использовал тот самый набор дизайна»): grouped cards (TgGroup), rows with a tile (TgRow), the field as on «Домен», one blue button.

import { MapPin, Search } from "lucide-react"
import { useSearchParams } from "next/navigation"
import { type ReactNode, Suspense, useCallback, useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { H2, Small } from "@/components/ui/typography"
import { TgGroup, TgNote, TgRow } from "@/components/tg/tg-list"
import { TgDock } from "@/components/tg/tg-dock"
import { tgPost } from "@/components/tg/tg-bridge.client"
import { FAR_SAVED_M, far, findSaved, NEAR_SAVED_M, nearSaved } from "@/lib/projects/geo.mjs"
import { fill } from "../../../_libs/words"
import { currentPoint, openLocationSettings, type Point } from "../../../_components/tg-location.client"
import { TgHead } from "../../../_components/tg-head.client"
import type { PlaceNewUi } from "./ui.i18n"

type Via = "here" | "map" | "no"
type Ask = { id: string; kind: string; title: string | null; state: string }
type Done = { title: string; line: string; mark: string }
type Saved = { id: string; name: string; lat: number; lon: number; at?: number }
type Answer = { ok?: boolean; error?: string; ask?: Ask; stub?: { lat: number; lon: number }; places?: Saved[] }

async function door(lang: string, body: object): Promise<Answer> {
  try {
    const r = await fetch(`/${lang}/tg/api/place`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
    return (await r.json().catch(() => ({ ok: false, error: String(r.status) }))) as Answer
  } catch {
    return { ok: false, error: "offline" }
  }
}

/** The map stub drawn as streets — the «Где» picture and the confirm screen's picture (one literal). */
const STREETS = "bg-[var(--tg-card)] bg-[linear-gradient(var(--border)_1px,transparent_1px),linear-gradient(90deg,var(--border)_1px,transparent_1px)] bg-[size:32px_32px]"
const dayOf = (unix: number | undefined, lang: string) => (unix ? new Intl.DateTimeFormat(lang, { day: "numeric", month: "long", year: "numeric" }).format(new Date(unix * 1000)) : "—")

const viaOf = (): Via => { const v = new URLSearchParams(window.location.search).get("via"); return v === "map" || v === "no" ? v : "here" }

/** `useSearchParams` needs its Suspense boundary: without it the server bails out of the whole page — 500 on «Рома 2», v0.3.317
 *  (the same boundary as `tg-soon.client.tsx`). The fallback is the window's own loading line. */
export function TgPlaceNew(props: { id: string; lang: string; ui: PlaceNewUi }) {
  return (
    <Suspense fallback={<div className="px-4 pt-6" data-block="tg-place-new-boot"><Small data-block="pn12sm">{props.ui.loading}</Small></div>}>
      <PlaceWindow {...props} />
    </Suspense>
  )
}

function PlaceWindow({ id, lang, ui }: { id: string; lang: string; ui: PlaceNewUi }) {
  const [via, setVia] = useState<Via | null>(null)
  const [ask, setAsk] = useState<Ask | null>(null)
  const [stub, setStub] = useState<{ lat: number; lon: number } | null>(null)
  const [places, setPlaces] = useState<Saved[]>([])
  // Roma 3458: 2 km first; scrolled to the end of the list — up to 10 km, no further; beyond it — the search over their own places
  const [reach, setReach] = useState(NEAR_SAVED_M)
  const [query, setQuery] = useState("")
  // Roma 3461: a place of the list opens its confirm screen (`&pick=<place id>`): the map with it, what it is, one button
  const pick = useSearchParams().get("pick")
  const end = useRef<HTMLDivElement | null>(null)
  const [missing, setMissing] = useState(false)
  const [name, setName] = useState("")
  const [point, setPoint] = useState<Point | null>(null)
  const [where, setWhere] = useState<"wait" | "denied" | "unavailable" | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<Done | null>(null)

  const takePoint = useCallback(async () => {
    setWhere("wait")
    const p = await currentPoint()
    if (typeof p === "string") { setWhere(p === "denied" ? "denied" : "unavailable"); return }
    setPoint(p)
    setWhere(null)
  }, [])

  const load = useCallback(async () => {
    setError(null)
    const v = viaOf()
    setVia(v)
    const r = await door(lang, { kind: "ask", ask: id })
    if (!r.ok || !r.ask) { if (r.error === "no-ask") setMissing(true); else setError(fill(ui.failed, { reason: r.error ?? "?" })); return }
    setAsk(r.ask)
    setStub(r.stub ?? null)
    setPlaces(r.places ?? [])
    setName(r.ask.kind.charAt(0).toUpperCase() + r.ask.kind.slice(1))
    if (r.ask.state !== "asked") return
    if (v === "no") {
      const d = await door(lang, { kind: "decline", ask: id })
      if (d.ok) setDone({ title: ui.noTitle, line: ui.noLine, mark: "👌" })
      else setError(fill(ui.failed, { reason: d.error ?? "?" }))
    } else if (v === "here") void takePoint()
  }, [id, lang, takePoint, ui])
  useEffect(() => { void load() }, [load])
  useEffect(() => { if (!done) return; const t = setTimeout(() => tgPost("web_app_close"), 1800); return () => clearTimeout(t) }, [done])

  const save = async () => {
    if (!point || !name.trim()) return
    setBusy(true)
    setError(null)
    const r = await door(lang, { kind: "save-place", ask: id, name: name.trim(), lat: point.lat, lon: point.lon, accuracy: point.accuracy, source: via === "map" ? "map" : "here" })
    setBusy(false)
    if (r.ok) setDone({ title: fill(ui.savedTitle, { name: name.trim() }), line: ui.savedLine, mark: "📍" })
    else setError(fill(ui.failed, { reason: r.error ?? "?" }))
  }

  // Roma 3452: a place kept before, near the point, is offered first — one tap, and nothing new is written
  const use = async (p: Saved) => {
    setBusy(true)
    setError(null)
    const r = await door(lang, { kind: "use-place", ask: id, place: p.id })
    setBusy(false)
    if (r.ok) setDone({ title: fill(ui.usedTitle, { name: p.name }), line: ui.usedLine, mark: "📍" })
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

  const big = "h-12 w-full rounded-xl text-[length:var(--fs-body)]"
  // Roma 3456: two containers — what was saved before scrolls above, the field of their own words is pinned at the bottom (TgDock);
  // the column is at least the phone's height, so a short screen keeps the dock at the bottom too
  const screen = (children: ReactNode, dock?: ReactNode) => (
    <div className="flex min-h-dvh flex-col gap-5" data-block="tg-place-new" data-app-column="">
      <TgHead line={ask?.title ?? undefined} title={ui.title} />
      <div className="flex flex-1 flex-col gap-6 px-3" data-block="tg-place-new-body">
        {children}
        {dock ? <TgDock name="tg-place-new">{dock}</TgDock> : <div className="pb-10" data-block="tg-place-new-end" />}
      </div>
    </div>
  )
  const outcome = (o: Done) => screen(
    <div className="flex flex-col items-center gap-2 px-4 py-10 text-center" data-block="tg-place-new-done" data-tg-place-done="">
      <span aria-hidden className="text-5xl leading-none">{o.mark}</span>
      <H2 data-block="pn2h2" variant="ui" className="text-balance">{o.title}</H2>
      <Small data-block="pn2sm" className="text-pretty">{o.line}</Small>
    </div>,
  )

  if (done) return outcome(done)
  if (missing) return outcome({ title: ui.none, line: ui.noneLine, mark: "🤷" })
  if (!ask || via === null) {
    return screen(
      <div className="flex flex-col gap-3" data-block="tg-place-new-wait">
        <Small data-block="pn3sm">{error ?? ui.loading}</Small>
        {error ? <Button onClick={() => { void load() }} type="button" variant="secondary">{ui.again}</Button> : null}
      </div>,
    )
  }
  if (ask.state !== "asked") return outcome({ title: ui.doneTitle, line: ui.doneLine, mark: "✅" })
  if (via === "no") return outcome({ title: ui.noTitle, line: error ?? ui.loading, mark: "👌" })

  const here = via === "here"
  // Roma 3456: «предыдущих мест может быть много» — every saved place within the circle (at most 20), the list scrolls above the dock
  const searching = query.trim().length > 0
  const near = searching ? findSaved(places, query, point).slice(0, 20) : nearSaved(places, point, reach, 20)
  const pointHint = point ? fill(ui.accuracy, { m: Math.round(point.accuracy ?? 0) }) : where === "wait" ? ui.hereWait : where === "denied" ? ui.denied : where === "unavailable" ? ui.unavailable : ui.hereLine
  const chosen = pick ? places.find((p) => p.id === pick) ?? null : null
  if (chosen) {
    const m = point ? far(nearSaved([chosen], point, Number.MAX_SAFE_INTEGER, 1)[0]?.m ?? 0, lang) : null
    return (
      <div className="flex min-h-dvh flex-col gap-5" data-block="tg-place-pick" data-app-column="">
        <TgHead back={{ href: `/${lang}/tg/place/${id}?via=${via}`, label: ui.title }} line={m ? fill(here ? ui.pickFromYou : ui.pickFromMap, { m }) : null} title={chosen.name} />
        <div className="flex flex-1 flex-col gap-6 px-3" data-block="tg-place-pick-body">
          <div aria-hidden className={`flex h-56 items-center justify-center rounded-xl ${STREETS}`} data-block="tg-place-pick-map"><MapPin className="size-9 text-primary" /></div>
          <TgGroup title={ui.pickPlace}>
            {m ? <TgRow aside={m} title={ui.pickDistance} /> : null}
            <TgRow aside={dayOf(chosen.at, lang)} divided={Boolean(m)} title={ui.pickSaved} />
          </TgGroup>
          <TgNote>{fill(ui.pickNote, { matter: ask.title ?? ask.kind })}</TgNote>
          {error ? <Small data-block="pn11sm" className="px-4 text-destructive" role="alert">{error}</Small> : null}
          <TgDock name="tg-place-pick">
            <Button className={big} data-tg-place-use="" disabled={busy} onClick={() => { void use(chosen) }} type="button">{ui.pickUse}</Button>
          </TgDock>
        </div>
      </div>
    )
  }
  const pointRow = here ? (
    <TgGroup title={ui.where}>
      <div data-block="tg-place-new-point" onClickCapture={(e) => { if (point || where === "wait") return; e.preventDefault(); if (where === "denied") openLocationSettings(); else void takePoint() }}>
        <TgRow aside={point ? "✓" : null} hint={pointHint} href={point || where === "wait" ? null : "#"} icon="locate-fixed" title={point ? ui.pointHere : where === "denied" ? ui.settings : ui.hereAsk} tone={point ? "green" : "blue"} />
      </div>
    </TgGroup>
  ) : (
    <TgGroup title={ui.where}>
      <Button
        aria-label={ui.mapTap}
        className={`h-48 w-full flex-col gap-2 rounded-none whitespace-normal ${STREETS}`}
        data-tg-place-map=""
        onClick={() => { if (stub) setPoint({ ...stub, accuracy: null, at: Date.now() }) }}
        type="button"
        variant="bare"
        size="bare"
      >
        <MapPin aria-hidden className="size-8 text-primary" />
        <span className="rounded-full bg-[var(--tg-card)] px-3 py-1 text-[length:var(--fs-body)] font-medium shadow-[0_0_0_1px_var(--border)]">{point ? ui.mapPicked : ui.mapTap}</span>
      </Button>
    </TgGroup>
  )
  return screen(
    <>
      {places.length ? (
        <InputGroup className="h-11 rounded-xl border-0 bg-[var(--tg-card)]" data-block="tg-place-new-search">
          <InputGroupAddon><Search aria-hidden /></InputGroupAddon>
          <InputGroupInput aria-label={ui.search} className="text-base" onChange={(e) => setQuery(e.target.value)} placeholder={ui.search} type="search" value={query} />
        </InputGroup>
      ) : null}
      {pointRow}
      {here ? null : <TgNote>{ui.mapStub}</TgNote>}
      {near.length ? (
        <TgGroup aside={searching ? null : fill(ui.nearAside, { km: reach / 1000 })} title={searching ? ui.found : ui.near}>
          {near.map((p, i) => (
            <TgRow aside={p.m === null ? null : far(p.m, lang)} divided={i > 0} href={`/${lang}/tg/place/${id}?via=${via}&pick=${p.id}`} icon="map-pin" key={p.id} title={p.name} tone="blue" />
          ))}
        </TgGroup>
      ) : searching ? <TgNote>{ui.nothing}</TgNote> : null}
      {!searching && places.length ? (
        <div data-block="tg-place-new-end" ref={end}>{reach >= FAR_SAVED_M ? <Small data-block="pn10sm" className="px-4">{ui.farNote}</Small> : null}</div>
      ) : null}
      {error ? <Small data-block="pn9sm" className="px-4 text-destructive" role="alert">{error}</Small> : null}
    </>,
    <>
      <InputGroup className="h-11 rounded-[10px]" data-block="tg-place-new-name">
        <InputGroupInput aria-label={ui.name} className="text-base" onChange={(e) => setName(e.target.value)} placeholder={ui.nameHint} value={name} />
      </InputGroup>
      <Button className={big} data-tg-place-save="" disabled={!point || !name.trim() || busy} onClick={() => { void save() }} type="button">{near.length ? ui.saveNew : ui.save}</Button>
    </>,
  )
}
