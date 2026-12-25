"use client"
// @local — the island of «Geo» (node step 918; Roma, Telegram 4103, the mock approved in 4113): the armed reminders by place from the place
// door, the person's point — silently when this bot already has it, by a press otherwise (the location is never asked unasked) — and the
// distances measured here, in the browser, by the shared geometry (`lib/projects/geo.mjs`). The chosen circle is remembered on this device.

import { FileText, Flag } from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { distanceM, far, RADII } from "@/lib/projects/geo.mjs"
import { currentPoint, keepPoint, type LocationState, type Point } from "../../../_components/tg-location.client"
import { TgLocationSettings } from "../../../_components/tg-location-settings.client"
import { TgGroup, TgNote } from "@/components/tg/tg-list.client"
import { TgNumberCells } from "../../../_components/tg-numbers"
import { TgPillTabs } from "../../../_components/tg-pill-tabs.client"
import { TgRowView } from "@/components/tg/tg-row"
import { fill, plural } from "../../../_libs/words"
import type { GeoUi } from "./ui.i18n"

type Reminder = { id: string; name: string; words: string; kind: string; radius: number; lat: number; lon: number; firedAt: number | null; file: { id: string; title: string; project: string } | null }
type Radius = "150" | "1000" | "5000" | "10000"
type Status = LocationState | "idle" | "asking"
const RADIUS_KEY = "fr-geo-radius"
const isRadius = (v: string | null): v is Radius => v === "150" || v === "1000" || v === "5000" || v === "10000"

/** «Ты здесь · точность 12 м · только что» — or the way to the point. */
function Here({ point, status, ask, ui }: { point: Point | null; status: Status; ask: () => void; ui: GeoUi }) {
  if (status === "ok" && point) {
    const min = Math.floor((Date.now() - point.at) / 60_000)
    const ago = min < 1 ? ui.now : fill(ui.minutes, { n: min })
    return <TgNote>{fill(ui.here, { m: Math.round(point.accuracy ?? 0) || "—", ago })}</TgNote>
  }
  const text = status === "asking" ? ui.asking : status === "denied" ? ui.denied : status === "unavailable" ? ui.unavailable : null
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl bg-[var(--tg-card)] px-4 py-3" data-block="tg-geo-here" role="status">
      {text ? <span className="min-w-0 flex-1 text-[length:var(--fs-small)] text-muted-foreground">{text}</span> : null}
      {status === "idle" ? <Button data-block="tg-geo-ask" onClick={ask} size="sm">{ui.ask}</Button> : null}
      {status === "denied" ? <TgLocationSettings label={ui.settings} /> : null}
    </div>
  )
}

export function TgGeo({ lang, ui }: { lang: string; ui: GeoUi }) {
  const [list, setList] = useState<Reminder[] | null>(null)
  const [today, setToday] = useState<number | null>(null)
  const [failed, setFailed] = useState(false)
  const [point, setPoint] = useState<Point | null>(null)
  const [status, setStatus] = useState<Status>("idle")
  const [radius, setRadiusState] = useState<Radius>("150")

  useEffect(() => { try { const r = localStorage.getItem(RADIUS_KEY); if (isRadius(r)) setRadiusState(r) } catch { /* no storage */ } }, [])
  useEffect(() => {
    let live = true
    fetch(`/${lang}/tg/api/place?list=1`, { cache: "no-store" })
      .then((r) => r.json())
      .then((j: { ok?: boolean; list?: Reminder[]; firedToday?: number }) => { if (!live) return; if (!j.ok || !j.list) { setFailed(true); return } setList(j.list); setToday(j.firedToday ?? 0) })
      .catch(() => { if (live) setFailed(true) })
    // the point only when the person already allowed it to this bot; otherwise a press asks («Показать, что рядом»)
    void currentPoint({ silent: true }).then((p) => {
      if (!live) return
      if (typeof p === "string") setStatus(p === "unavailable" ? "unavailable" : "idle")
      else { setPoint(p); setStatus("ok") }
    })
    return () => { live = false }
  }, [lang])

  const ask = async () => {
    setStatus("asking")
    const p = await currentPoint()
    if (typeof p === "string") { setStatus(p); return }
    setPoint(p)
    setStatus("ok")
    // a press: the circles this point is inside fire now, the point itself is not kept in the track
    void keepPoint(lang, p, { kind: "check" })
  }
  const setRadius = (r: Radius) => { setRadiusState(r); try { localStorage.setItem(RADIUS_KEY, r) } catch { /* no storage */ } }

  const measured = useMemo(() => (list ?? [])
    .map((r) => ({ r, d: point ? distanceM(point, r) : null }))
    .sort((a, b) => (a.d ?? Infinity) - (b.d ?? Infinity) || a.r.name.localeCompare(b.r.name, lang)), [list, point, lang])
  const circle = Number(radius)
  const inside = point ? measured.filter((x) => (x.d ?? Infinity) <= circle) : measured
  const beyond = measured.length - inside.length
  const size = ui.radii[radius].size

  const pills = RADII.map((m) => {
    const key = String(m) as Radius
    return { key, label: `${ui.radii[key].name} · ${ui.radii[key].size}`, short: ui.radii[key].size, long: <span className="truncate">{ui.radii[key].name} · {ui.radii[key].size}</span> }
  })

  return (
    <>
      <TgNumberCells
        cells={[{ value: list?.length, label: plural(ui.numbers.total, list?.length ?? 0, lang) }, { value: list ? (point ? inside.length : "—") : null, label: ui.numbers.inRadius }, { value: today, label: plural(ui.numbers.today, today ?? 0, lang) }]}
        loading={ui.loading}
      />
      <TgPillTabs items={pills} label={ui.radiiLabel} onChange={setRadius} value={radius} />
      <Here ask={() => void ask()} point={point} status={status} ui={ui} />
      {failed ? <TgNote>{ui.failed}</TgNote> : null}
      {list && !list.length ? <TgNote>{ui.empty}</TgNote> : null}
      {list && list.length ? (
        <TgGroup>
          {inside.map(({ r, d }, i) => (
            <TgRowView
              divided={i > 0}
              href={r.file ? `/${lang}/tg/projects/${r.file.project}/${r.file.id}` : null}
              key={r.id}
              marks={d !== null ? <span className="font-medium text-[length:var(--fs-small)] text-primary tabular-nums" data-block="tg-geo-far">{far(d, lang)}</span> : null}
              media={r.kind === "plan" ? <Flag aria-hidden className="size-[18px]" /> : <FileText aria-hidden className="size-[18px]" />}
              title={r.name}
              tone="pink"
            >
              <span className="line-clamp-2 text-[length:var(--fs-small)] text-foreground leading-snug" data-block="tg-geo-words">{r.words}</span>
              <span className="line-clamp-1 text-[length:var(--fs-small)] text-muted-foreground" data-block="tg-geo-meta">
                {[r.kind === "plan" ? ui.kinds.plan : ui.kinds.note, r.file ? fill(ui.matter, { title: r.file.title }) : null].filter(Boolean).join(" · ")}
              </span>
            </TgRowView>
          ))}
          {point && (beyond > 0 || !inside.length) ? (
            <p className="px-4 py-3.5 text-[length:var(--fs-small)] text-muted-foreground leading-normal" data-block="tg-geo-beyond">
              {[!inside.length ? fill(ui.noneInside, { r: size }) : null, beyond > 0 ? fill(plural(radius === "10000" ? ui.beyondAll : ui.beyond, beyond, lang), { r: size }) : null].filter(Boolean).join(" ")}
            </p>
          ) : null}
        </TgGroup>
      ) : null}
    </>
  )
}
