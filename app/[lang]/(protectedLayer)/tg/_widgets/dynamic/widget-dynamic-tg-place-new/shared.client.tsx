"use client"
// @local — what the two windows of «Новое место» share (core steps 993-9, 996-2): the screen of two containers — what was found scrolls above,
// the name and the button stay under the thumb (Roma 3456) — its outcome, and where to look first. Bound to this widget.

import { type ReactNode, useEffect, useMemo, useState } from "react"
import { TgDock } from "@/components/tg/tg-dock"
import { H2, Small } from "@/components/ui/typography"
import { TgHead } from "../../../_components/tg-head.client"
import { currentPoint } from "../../../_components/tg-location.client"
import type { MyPlace } from "../../../_components/tg-places-door.client"

export const BIG = "h-12 w-full rounded-xl text-[length:var(--fs-body)]"
export type Done = { title: string; line: string; mark: string }

/** The column is at least the phone's height, so a short screen keeps the dock at the bottom too. */
export function PlaceScreen({ title, line, back, dock, children }: { title: string; line?: string; back?: { href: string; label: string }; dock?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col gap-5" data-app-column="" data-block="tg-place-new">
      <TgHead back={back} line={line} title={title} />
      <div className="flex flex-1 flex-col gap-6 px-3" data-block="tg-place-new-body">
        {children}
        {dock ? <TgDock name="tg-place-new">{dock}</TgDock> : <div className="pb-10" data-block="tg-place-new-end" />}
      </div>
    </div>
  )
}

export function Outcome({ title, line, mark }: Done) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-10 text-center" data-block="tg-place-new-done" data-tg-place-done="">
      <span aria-hidden className="text-5xl leading-none">{mark}</span>
      <H2 className="text-balance" data-block="pn2h2" variant="ui">{title}</H2>
      <Small className="text-pretty" data-block="pn2sm">{line}</Small>
    </div>
  )
}

/** Where to look first: the phone's point when this bot already has it — nobody is asked for it here — else the person's home (`home`: a stand-in,
 *  so nothing may be called «near you» by it). */
export function useNear(places: MyPlace[]): { lat: number; lon: number; home?: boolean } | null {
  const [phone, setPhone] = useState<{ lat: number; lon: number } | null>(null)
  useEffect(() => { let live = true; void currentPoint({ silent: true }).then((p) => { if (live && typeof p !== "string") setPhone({ lat: p.lat, lon: p.lon }) }); return () => { live = false } }, [])
  const home = places.find((p) => p.kind === "home" && p.mine)
  return useMemo(() => phone ?? (home ? { lat: home.lat, lon: home.lon, home: true } : null), [phone, home])
}
