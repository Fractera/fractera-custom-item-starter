"use client"
// @local — «📍 Рядом» of the Mini App's Projects (node step 917; Roma, Telegram 4032: «рядом … задачи поблизости ко мне»; 4034: «сортировать
// по отношению к первой записи … или … к последней карточке … небольшой модальное окно»; the mock approved in 4043). `useNear` — the
// person's point at the press (kept in this element's track, the default «где я был» mode) and which event counts, remembered on this
// device; `TgNearLine` — «Ты здесь» or why not; `TgNearDialog` — the small window of a second press: the first or the last event, and the
// switch «Записывать, где я был, при каждом открытии» (the mode `open` of the place door).

import { useCallback, useEffect, useState } from "react"
import { AppDialog } from "@/components/dialog/app-dialog.client"
import type { AppDialogUi } from "@/components/dialog/app-dialog.i18n"
import { Button } from "@/components/ui/button"
import { Field, FieldContent, FieldDescription, FieldLabel } from "@/components/ui/field"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Switch } from "@/components/ui/switch"
import { currentPoint, keepPoint, type LocationState, type Point } from "../../../_components/tg-location.client"
import { TgLocationSettings } from "../../../_components/tg-location-settings.client"
import type { TreeUi } from "./ui.i18n"

export type NearFrom = "first" | "last"
const FROM_KEY = "fr-near-from"

export type NearState = { point: Point | null; status: LocationState | "idle" | "asking"; from: NearFrom; setFrom: (f: NearFrom) => void; ask: () => Promise<void> }

/** The point at the press (reused for two minutes) and the remembered choice of the event that counts. */
export function useNear(lang: string): NearState {
  const [point, setPoint] = useState<Point | null>(null)
  const [status, setStatus] = useState<NearState["status"]>("idle")
  const [from, setFromState] = useState<NearFrom>("last")
  useEffect(() => { try { if (localStorage.getItem(FROM_KEY) === "first") setFromState("first") } catch { /* no storage */ } }, [])
  const setFrom = useCallback((f: NearFrom) => { setFromState(f); try { localStorage.setItem(FROM_KEY, f) } catch { /* no storage */ } }, [])
  const ask = useCallback(async () => {
    setStatus("asking")
    const p = await currentPoint()
    if (typeof p === "string") { setStatus(p); return }
    setPoint(p)
    setStatus("ok")
    void keepPoint(lang, p)
  }, [lang])
  return { point, status, from, setFrom, ask }
}

/** The query of the tree's door for «Рядом»: `&near=<lat>,<lon>&from=…`, or nothing without a point. */
export const nearQuery = (n: NearState | null) => (n?.point ? `&near=${n.point.lat.toFixed(6)},${n.point.lon.toFixed(6)}&from=${n.from}` : "")

/** «1,2 км» · «350 м». */
export function distanceWords(m: number, lang: string, ui: TreeUi["near"]): string {
  if (m < 1000) return ui.m.replace("{n}", String(Math.max(10, Math.round(m / 10) * 10)))
  return ui.km.replace("{n}", new Intl.NumberFormat(lang, { maximumFractionDigits: m < 10_000 ? 1 : 0 }).format(m / 1000))
}

export function TgNearLine({ near, ui }: { near: NearState; ui: TreeUi["near"] }) {
  const text = near.status === "asking" ? ui.asking
    : near.status === "ok" && near.point ? ui.here.replace("{m}", String(Math.round(near.point.accuracy ?? 0) || "—"))
      : near.status === "denied" ? ui.denied : near.status === "unavailable" ? ui.unavailable : null
  if (!text) return null
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl bg-[var(--tg-card)] px-4 py-2.5 text-[length:var(--fs-small)] text-muted-foreground" data-block="tg-near-line" role="status">
      <span className="min-w-0">{text}</span>
      {near.status === "denied" ? <TgLocationSettings label={ui.settings} /> : null}
    </div>
  )
}

export function TgNearDialog({ open, onOpenChange, near, lang, ui, dialogUi }: {
  open: boolean; onOpenChange: (o: boolean) => void; near: NearState; lang: string; ui: TreeUi["near"]; dialogUi: AppDialogUi
}) {
  const [track, setTrack] = useState<boolean | null>(null)
  useEffect(() => {
    if (!open) return
    fetch(`/${lang}/tg/api/place`, { cache: "no-store" }).then((r) => r.json()).then((j: { ok?: boolean; mode?: string }) => setTrack(j.ok ? j.mode === "open" : null)).catch(() => setTrack(null))
  }, [open, lang])
  const setMode = (on: boolean) => {
    setTrack(on)
    void fetch(`/${lang}/tg/api/place`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind: "mode", mode: on ? "open" : "press" }) })
  }
  return (
    <AppDialog description={ui.text} onOpenChange={onOpenChange} open={open} size="sm" title={ui.title} ui={dialogUi}>
      <div className="flex flex-col gap-5" data-block="tg-near-dialog">
        <RadioGroup onValueChange={(v) => { near.setFrom(v === "first" ? "first" : "last"); onOpenChange(false) }} value={near.from}>
          {(["first", "last"] as const).map((f) => (
            <Field data-block="tg-near-from" key={f} orientation="horizontal">
              <RadioGroupItem id={`near-${f}`} value={f} />
              <FieldContent>
                <FieldLabel htmlFor={`near-${f}`}>{f === "first" ? ui.first : ui.last}</FieldLabel>
                <FieldDescription>{f === "first" ? ui.firstHint : ui.lastHint}</FieldDescription>
              </FieldContent>
            </Field>
          ))}
        </RadioGroup>
        <Field data-block="tg-near-track" orientation="horizontal">
          <FieldContent>
            <FieldLabel htmlFor="near-track">{ui.track}</FieldLabel>
            <FieldDescription>{ui.trackHint}</FieldDescription>
          </FieldContent>
          <Switch checked={track ?? false} disabled={track === null} id="near-track" onCheckedChange={setMode} />
        </Field>
      </div>
    </AppDialog>
  )
}
