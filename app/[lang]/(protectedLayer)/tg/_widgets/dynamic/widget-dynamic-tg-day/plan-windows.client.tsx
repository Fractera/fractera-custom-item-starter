"use client"
// @local — the two windows of the day's chat (core step 1011-11; the stills talk-3 and talk-pin agreed, Telegram 4259–4270): a place found by words, by a finger or by the phone and given its name, and a shop the
// planner offers — where it is, the road to it, why it is offered. 🔒 A shop is only SHOWN by its key: «Принять» chooses it. Both come up from below and leave the talk where it was. Bound to this widget.

import { ChevronLeft, CircleHelp, MapPin, NotebookPen, ReceiptText } from "lucide-react"
import { type ReactNode, useCallback, useEffect, useMemo, useState } from "react"
import { TgGroup, TgNote } from "@/components/tg/tg-list.client"
import { TgRowView } from "@/components/tg/tg-row"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { currentPoint } from "../../../_components/tg-location.client"
import { addressOf, type Spot, TgPlaceFinder } from "../../../_components/tg-place-finder.client"
import type { PlaceFinderUi } from "../../../_components/tg-place-finder.i18n"
import { useGround } from "../../../_components/tg-ground.client"
import type { PlanUi } from "./plan.i18n"
import type { PlanPoint, PlanQuestion, PlanShop } from "./plan-door.client"
import type { DayUi } from "./ui.i18n"
import { Way } from "./way.client"

/** What a place is asked for: their home, their work, where they are, where a thing will be, a shop of their own. */
export type PlaceAs = "home" | "work" | "name" | "spot" | "shop"
const I = "size-[18px]"
const BIG = "h-12 flex-1 rounded-xl text-[length:var(--fs-body)]"
const SIGN = { map: MapPin, matters: ReceiptText, note: NotebookPen } as const

/** A window as high as the phone nearly: its head, what scrolls, what stays under the thumb. */
function Window({ name, title, line, back, onClose, children, dock }: { name: string; title: string; line: string; back: string; onClose: () => void; children: ReactNode; dock: ReactNode }) {
  return (
    <Sheet onOpenChange={(v) => { if (!v) onClose() }} open>
      <SheetContent className="h-[94dvh] gap-0 rounded-t-2xl border-0 bg-[var(--tg-page)] p-0" data-block={name} onOpenAutoFocus={(e) => e.preventDefault()} showCloseButton={false} side="bottom">
        <SheetHeader className="gap-0.5 px-4 pt-2 pb-3">
          <Button className="-ml-2 h-11 self-start gap-0.5 px-1 font-normal text-[length:var(--fs-body)] text-primary" onClick={onClose} type="button" variant="ghost"><ChevronLeft aria-hidden className="size-5" />{back}</Button>
          <SheetTitle className="text-[length:var(--fs-h3)]">{title}</SheetTitle>
          <SheetDescription className="text-[length:var(--fs-small)]">{line}</SheetDescription>
        </SheetHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain px-3 pb-6" data-block={`${name}-body`}>{children}</div>
        <div className="flex shrink-0 flex-col gap-3 border-border border-t bg-[var(--tg-card)] px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]" data-block={`${name}-dock`}>{dock}</div>
      </SheetContent>
    </Sheet>
  )
}

/** `at` — a point the phone has already given: only its name is asked. `onAdd` → the place, and whether it goes to «Мои места». */
export function PlanPlaceWindow({ as, at, lang, ui, finder, busy, onAdd, onClose }: { as: PlaceAs; at: PlanPoint | null; lang: string; ui: PlanUi["place"]; finder: PlaceFinderUi; busy: boolean; onAdd: (p: PlanPoint, keep: boolean) => void; onClose: () => void }) {
  const ground = useGround(lang)
  const [spot, setSpot] = useState<Spot | null>(at ? { ...at, how: "here", name: null, address: null, away: null, accuracy: null } : null)
  const [name, setName] = useState<string | null>(null) // null — they have not touched it: the found name stands there
  const [keep, setKeep] = useState(true)
  const [phone, setPhone] = useState<{ lat: number; lon: number } | null>(null)
  useEffect(() => { let live = true; void currentPoint({ silent: true }).then((p) => { if (live && typeof p !== "string") setPhone({ lat: p.lat, lon: p.lon }) }); return () => { live = false } }, [])
  const home = ground?.places.find((p) => p.mine && p.kind === "home") ?? null
  const near = useMemo(() => phone ?? (home ? { lat: home.lat, lon: home.lon } : null), [phone, home])
  // one function for the life of the window: the finder looks again whenever it changes, and a new search takes the choice away
  const onSpot = useCallback((s: Spot | null) => { setSpot(s); if (s?.how === "words") setName(null) }, [])
  const named = as !== "home" && as !== "work"
  const words = (name ?? (spot?.how === "words" ? spot.name : null) ?? "").trim()
  // a spot of the map may go without a name of its own: what stands there says it
  const called = words || (as === "spot" ? spot?.name ?? finder.point : "")
  const add = () => { if (spot) onAdd({ lat: spot.lat, lon: spot.lon, ...(named ? { name: called } : {}), ...(addressOf(spot, called) ? { address: addressOf(spot, called) as string } : {}) }, keep) }
  const dock = (
    <>
      {spot && named ? (
        <>
          <Field data-block="hyngf" className="gap-1.5">
            <FieldLabel className="text-[length:var(--fs-small)] text-muted-foreground" htmlFor="tg-plan-place-name">{ui.what}</FieldLabel>
            <Input autoComplete="off" className="h-12 rounded-xl text-[length:var(--fs-body)] md:text-[length:var(--fs-body)]" id="tg-plan-place-name" maxLength={80} onChange={(e) => setName(e.target.value)} placeholder={ui.hint} value={name ?? (spot.how === "words" ? spot.name ?? "" : "")} />
          </Field>
          {as === "name" ? null : (
            <Field data-block="sb465" className="min-h-11 items-center gap-3" orientation="horizontal">
              <Checkbox checked={keep} className="size-6 rounded-md [&_svg]:size-4" id="tg-plan-place-keep" onCheckedChange={(v) => setKeep(v === true)} />
              <FieldLabel className="font-normal text-[length:var(--fs-body)]" htmlFor="tg-plan-place-keep">{ui.keep}</FieldLabel>
            </Field>
          )}
        </>
      ) : null}
      <div className="flex gap-2" data-block="tg-plan-place-acts">
        <Button className={`${BIG} text-destructive`} onClick={onClose} type="button" variant="secondary">{ui.cancel}</Button>
        <Button className={BIG} data-tg-plan-add="" disabled={busy || !spot || (named && !called)} onClick={add} type="button">{ui.add}</Button>
      </div>
    </>
  )
  return (
    <Window back={ui.back} dock={dock} line={ui.line} name="tg-plan-place" onClose={onClose} title={ui[as]}>
      {ground ? <TgPlaceFinder areas={ground.areas} lang={lang} look={named ? "place" : as} near={near} onSpot={onSpot} places={ground.places} spot={spot} ui={finder} /> : <Skeleton className="h-72 w-full rounded-xl" />}
    </Window>
  )
}

export function PlanShopWindow({ shop, question, lang, ui, way, back, busy, onChoose, onClose }: { shop: PlanShop; question: PlanQuestion; lang: string; ui: PlanUi["shop"]; way: DayUi["way"]; back: string; busy: boolean; onChoose: (on: boolean) => void; onClose: () => void }) {
  const from = question.anchors?.find((a) => a.name) ?? null
  const dock = (
    <div className="flex gap-2" data-block="tg-plan-shop-acts">
      <Button className={`${BIG} text-destructive`} disabled={busy} onClick={() => onChoose(false)} type="button" variant="secondary">{ui.decline}</Button>
      <Button className={BIG} data-tg-plan-accept="" disabled={busy} onClick={() => onChoose(true)} type="button">{ui.accept}</Button>
    </div>
  )
  return (
    <Window back={back} dock={dock} line={shop.address ?? ""} name="tg-plan-shop" onClose={onClose} title={shop.name}>
      <Way before={from ? { name: from.name as string, lat: from.lat, lon: from.lon, n: 0 } : null} big lang={lang} to={{ name: shop.name, lat: shop.lat, lon: shop.lon, n: 0 }} ui={way} />
      <TgGroup head={<span className="flex items-center gap-2 px-4 font-semibold text-[length:var(--fs-body)]" data-block="tg-plan-shop-why"><CircleHelp aria-hidden className="size-5 text-primary" />{ui.why}</span>}>
        {shop.own ? <TgRowView media={<MapPin aria-hidden className={I} />} title={ui.own} tone="blue" /> : shop.why.map((x, i) => {
          const Sign = SIGN[x.from as keyof typeof SIGN] ?? CircleHelp
          return <TgRowView divided={i > 0} hint={x.sub} key={x.text} media={<Sign aria-hidden className={I} />} title={x.text} tone={x.from === "map" ? "blue" : x.from === "matters" ? "green" : "orange"} />
        })}
      </TgGroup>
      {!shop.own && shop.why.every((x) => x.from === "map") ? <TgNote>{ui.bare}</TgNote> : null}
    </Window>
  )
}
