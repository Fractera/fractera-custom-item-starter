"use client"
// @local — «Новое место», the window of the place question (core step 993-9; Roma, Telegram 3426: «Открывается мини приложение где
// пользователь может отредактировать надписи … я хочу добавить но уже уехал … Или нет не надо это запоминать»; 3440: «вместо карты
// показываем картинку заглушку и любой клик на эту карту возвращает одно и ту же координату»). Opened by one of the three buttons under the
// answer: `via=here` — the phone's point (Telegram's LocationManager); `via=map` — a point from the map, today a STUB of Geochron's door
// «место»; `via=no` — declined at once. The name is editable; a save or a decline says what happened and closes the window by itself.
// Bound to this screen only: its door is `tg/api/place` (kinds `ask`, `save-place`, `decline`). Drawn in the Mini App's own set (Roma 3447:
// «ты не использовал тот самый набор дизайна»): grouped cards (TgGroup), rows with a tile (TgRow), the field as on «Домен», one blue button.

import { MapPin } from "lucide-react"
import { type ReactNode, useCallback, useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { InputGroup, InputGroupInput } from "@/components/ui/input-group"
import { H2, Small } from "@/components/ui/typography"
import { TgGroup, TgNote, TgRow } from "@/components/tg/tg-list"
import { tgPost } from "@/components/tg/tg-bridge.client"
import { far, nearSaved } from "@/lib/projects/geo.mjs"
import { fill } from "../../../_libs/words"
import { currentPoint, openLocationSettings, type Point } from "../../../_components/tg-location.client"
import { TgHead } from "../../../_components/tg-head.client"
import type { PlaceNewUi } from "./ui.i18n"

type Via = "here" | "map" | "no"
type Ask = { id: string; kind: string; title: string | null; state: string }
type Done = { title: string; line: string; mark: string }
type Saved = { id: string; name: string; lat: number; lon: number }
type Answer = { ok?: boolean; error?: string; ask?: Ask; stub?: { lat: number; lon: number }; places?: Saved[] }

async function door(lang: string, body: object): Promise<Answer> {
  try {
    const r = await fetch(`/${lang}/tg/api/place`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
    return (await r.json().catch(() => ({ ok: false, error: String(r.status) }))) as Answer
  } catch {
    return { ok: false, error: "offline" }
  }
}

const viaOf = (): Via => { const v = new URLSearchParams(window.location.search).get("via"); return v === "map" || v === "no" ? v : "here" }

export function TgPlaceNew({ id, lang, ui }: { id: string; lang: string; ui: PlaceNewUi }) {
  const [via, setVia] = useState<Via | null>(null)
  const [ask, setAsk] = useState<Ask | null>(null)
  const [stub, setStub] = useState<{ lat: number; lon: number } | null>(null)
  const [places, setPlaces] = useState<Saved[]>([])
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

  const big = "h-12 w-full rounded-xl text-[length:var(--fs-body)]"
  // every screen of the Mini App opens with its large title (TgHead, ☰ beside it); the matter is the line under it
  const screen = (children: ReactNode) => (
    <div className="flex flex-col gap-5 pb-10" data-block="tg-place-new" data-app-column="">
      <TgHead line={ask?.title ?? undefined} title={ui.title} />
      <div className="flex flex-col gap-6 px-3" data-block="tg-place-new-body">{children}</div>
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
  const near = nearSaved(places, point)
  const pointHint = point ? fill(ui.accuracy, { m: Math.round(point.accuracy ?? 0) }) : where === "wait" ? ui.hereWait : where === "denied" ? ui.denied : where === "unavailable" ? ui.unavailable : ui.hereLine
  return screen(
    <>
      {near.length ? (
        <TgGroup aside={ui.nearAside} title={ui.near}>
          {near.map((p, i) => (
            <div data-block="tg-place-new-near" key={p.id} onClickCapture={(e) => { e.preventDefault(); if (!busy) void use(p) }}>
              <TgRow aside={far(p.m, lang)} divided={i > 0} href="#" icon="map-pin" title={p.name} tone="blue" />
            </div>
          ))}
        </TgGroup>
      ) : null}
      <TgGroup title={ui.name}>
        <div className="px-4 py-3.5" data-block="tg-place-new-name">
          <InputGroup className="h-11 rounded-[10px]">
            <InputGroupInput aria-label={ui.name} className="text-base" onChange={(e) => setName(e.target.value)} placeholder={ui.nameHint} value={name} />
          </InputGroup>
        </div>
      </TgGroup>
      <TgGroup title={ui.where}>
        {here ? (
          <div data-block="tg-place-new-point" onClickCapture={(e) => { if (point || where === "wait") return; e.preventDefault(); if (where === "denied") openLocationSettings(); else void takePoint() }}>
            <TgRow aside={point ? "✓" : null} hint={pointHint} href={point || where === "wait" ? null : "#"} icon="locate-fixed" title={point ? ui.pointHere : where === "denied" ? ui.settings : ui.hereAsk} tone={point ? "green" : "blue"} />
          </div>
        ) : (
          <Button
            aria-label={ui.mapTap}
            className="h-48 w-full flex-col gap-2 rounded-none bg-[var(--tg-card)] bg-[linear-gradient(var(--border)_1px,transparent_1px),linear-gradient(90deg,var(--border)_1px,transparent_1px)] bg-[size:32px_32px] whitespace-normal"
            data-tg-place-map=""
            onClick={() => { if (stub) setPoint({ ...stub, accuracy: null, at: Date.now() }) }}
            type="button"
            variant="bare"
            size="bare"
          >
            <MapPin aria-hidden className="size-8 text-primary" />
            <span className="rounded-full bg-[var(--tg-card)] px-3 py-1 text-[length:var(--fs-body)] font-medium shadow-[0_0_0_1px_var(--border)]">{point ? ui.mapPicked : ui.mapTap}</span>
          </Button>
        )}
      </TgGroup>
      {here ? null : <TgNote>{ui.mapStub}</TgNote>}
      <Button className={big} data-tg-place-save="" disabled={!point || !name.trim() || busy} onClick={() => { void save() }} type="button">{near.length ? ui.saveNew : ui.save}</Button>
      {error ? <Small data-block="pn9sm" className="px-4 text-destructive" role="alert">{error}</Small> : null}
    </>,
  )
}
