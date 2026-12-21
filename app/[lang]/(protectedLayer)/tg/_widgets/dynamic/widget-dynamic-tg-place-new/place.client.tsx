"use client"
// @local — «Новое место», the window of the place question (core step 993-9; Roma, Telegram 3426: «Открывается мини приложение где
// пользователь может отредактировать надписи … я хочу добавить но уже уехал … Или нет не надо это запоминать»; 3440: «вместо карты
// показываем картинку заглушку и любой клик на эту карту возвращает одно и ту же координату»). Opened by one of the three buttons under the
// answer: `via=here` — the phone's point (Telegram's LocationManager); `via=map` — a point from the map, today a STUB of Geochron's door
// «место»; `via=no` — declined at once. The name is editable; a save or a decline says what happened and closes the window by itself.
// Bound to this screen only: its door is `tg/api/place` (kinds `ask`, `save-place`, `decline`).

import { MapPin, X } from "lucide-react"
import { type ReactNode, useCallback, useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { H2, Small } from "@/components/ui/typography"
import { tgPost } from "@/components/tg/tg-bridge.client"
import { TgSheet } from "@/components/tg/tg-sheet"
import { fill } from "../../../_libs/words"
import { currentPoint, openLocationSettings, type Point } from "../../../_components/tg-location.client"
import type { PlaceNewUi } from "./ui.i18n"

type Via = "here" | "map" | "no"
type Ask = { id: string; kind: string; title: string | null; state: string }
type Done = { title: string; line: string; mark: string }
type Answer = { ok?: boolean; error?: string; ask?: Ask; stub?: { lat: number; lon: number } }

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

  const closeButton = (
    <Button aria-label={ui.close} className="-mr-2 shrink-0" onClick={() => tgPost("web_app_close")} size="icon" type="button" variant="ghost"><X /></Button>
  )
  // `data-tg-head`: the window draws its own head — the Mini App's bar hides, the sheet sits at the bottom of the phone (as `choice/<id>`)
  const sheet = (body: ReactNode) => <TgSheet name="tg-place-new">{body}</TgSheet>
  const note = (head: string, line: string, extra?: ReactNode) => sheet(
    <div className="flex flex-col gap-3" data-block="tg-place-new-note">
      <div className="flex items-start justify-between gap-3" data-block="tg-place-new-note-head"><H2 data-block="pn1h2" variant="ui">{head}</H2>{closeButton}</div>
      <Small data-block="pn1sm">{line}</Small>
      {extra}
    </div>,
  )

  if (done) {
    return sheet(
      <div className="flex flex-col items-center gap-2 py-6 text-center" data-block="tg-place-new-done" data-tg-place-done="">
        <span aria-hidden className="text-5xl leading-none">{done.mark}</span>
        <H2 data-block="pn2h2" variant="ui" className="text-balance">{done.title}</H2>
        <Small data-block="pn2sm" className="text-pretty">{done.line}</Small>
      </div>,
    )
  }
  if (missing) return note(ui.none, ui.noneLine)
  if (!ask || via === null) {
    return sheet(
      <div className="flex flex-col gap-3" data-block="tg-place-new-wait">
        <Small data-block="pn3sm">{error ?? ui.loading}</Small>
        {error ? <Button onClick={() => { void load() }} type="button" variant="secondary">{ui.again}</Button> : null}
      </div>,
    )
  }
  if (ask.state !== "asked") return note(ui.doneTitle, ui.doneLine)
  if (via === "no") return note(ui.noTitle, error ?? ui.loading)

  const big = "h-12 w-full rounded-xl text-[length:var(--fs-body)]"
  return sheet(
    <>
      <div className="flex items-start justify-between gap-3" data-block="tg-place-new-head">
        <Small data-block="pn4sm" className="truncate pt-2">{ask.title ?? ui.title}</Small>
        {closeButton}
      </div>
      <div className="flex flex-col gap-1.5" data-block="tg-place-new-words">
        <H2 data-block="pn5h2" variant="ui">{ui.title}</H2>
        <Small data-block="pn5sm" className="text-pretty text-foreground">{via === "map" ? ui.mapLine : ui.hereLine}</Small>
      </div>
      <Field data-block="tg-place-new-name">
        <FieldLabel htmlFor="tg-place-name">{ui.name}</FieldLabel>
        <Input id="tg-place-name" onChange={(e) => setName(e.target.value)} placeholder={ui.nameHint} value={name} />
      </Field>
      {via === "map" ? (
        <Button
          aria-label={ui.mapTap}
          className="relative h-44 w-full flex-col gap-2 overflow-hidden rounded-xl border-2 border-dashed border-border bg-muted"
          data-tg-place-map=""
          onClick={() => { if (stub) setPoint({ ...stub, accuracy: null, at: Date.now() }) }}
          type="button"
          variant="outline"
        >
          <MapPin className="size-8 text-primary" aria-hidden />
          <span>{point ? ui.mapPicked : ui.mapTap}</span>
          <span className="px-6 text-xs whitespace-normal text-muted-foreground">{ui.mapStub}</span>
        </Button>
      ) : (
        <div className="flex flex-col gap-2" data-block="tg-place-new-here">
          {point ? <Small data-block="pn6sm" className="text-foreground">📍 {fill(ui.accuracy, { m: Math.round(point.accuracy ?? 0) })}</Small> : null}
          {where === "wait" ? <Small data-block="pn7sm">{ui.hereWait}</Small> : null}
          {where === "denied" || where === "unavailable" ? (
            <>
              <Small data-block="pn8sm">{where === "denied" ? ui.denied : ui.unavailable}</Small>
              {where === "denied" ? <Button onClick={openLocationSettings} type="button" variant="secondary">{ui.settings}</Button> : null}
            </>
          ) : null}
          {!point && where === null ? <Button onClick={() => { void takePoint() }} type="button" variant="secondary">{ui.hereAsk}</Button> : null}
        </div>
      )}
      <Button className={big} data-tg-place-save="" disabled={!point || !name.trim() || busy} onClick={() => { void save() }} type="button">{ui.save}</Button>
      {error ? <Small data-block="pn9sm" className="text-destructive" role="alert">{error}</Small> : null}
    </>,
  )
}
