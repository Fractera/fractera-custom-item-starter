"use client"
// @local — «Мои места» (core step 996-3; Roma, 2026-12-22, the still `6-places.png` agreed; 3743: «Домов может быть два у каждого пользователя»): the
// places of every day on his own street map, then the others by how far they are. A home that is not there yet is a row that asks for it — the
// day has nowhere to begin without it. A row opens the place's window. Its door — tg/api/places. Bound to this widget.

import { Briefcase, House, MapPin, Search } from "lucide-react"
import Link from "@/components/tg/tg-link.client"
import { useCallback, useEffect, useMemo, useState } from "react"
import type { AppDialogUi } from "@/components/dialog/app-dialog.i18n"
import { type Pin, StreetMap } from "@/components/maps/street-map.client"
import { TgDock } from "@/components/tg/tg-dock"
import { TgGroup, TgNote } from "@/components/tg/tg-list.client"
import { TgRowView } from "@/components/tg/tg-row"
import { buttonVariants } from "@/components/ui/button"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { cn } from "@/lib/utils"
import { distanceM, far, findSaved } from "@/lib/projects/geo.mjs"
import { TgHead } from "../../../_components/tg-head.client"
import { currentPoint } from "../../../_components/tg-location.client"
import { areaAt, type MapArea, type MyPlace, placesDoor } from "../../../_components/tg-places-door.client"
import { plural } from "../../../_libs/words"
import { PlaceWindow } from "./place-window.client"
import type { PlacesUi } from "./ui.i18n"

/** From this many the eye no longer finds a place faster than its name. */
const MANY = 6
const I = "size-[18px]"
const FACE = { home: { icon: <House aria-hidden className={I} />, tone: "green" }, work: { icon: <Briefcase aria-hidden className={I} />, tone: "orange" }, other: { icon: <MapPin aria-hidden className={I} />, tone: "blue" } } as const
const inside = (a: MapArea | null, p: { lat: number; lon: number }) => Boolean(a && p.lon >= a.box[0] && p.lon <= a.box[2] && p.lat >= a.box[1] && p.lat <= a.box[3])

export function TgPlaces({ lang, ui, dialogUi }: { lang: string; ui: PlacesUi; dialogUi: AppDialogUi }) {
  const [data, setData] = useState<{ places: MyPlace[]; areas: MapArea[]; alone: boolean } | null>(null)
  const [failed, setFailed] = useState(false)
  const [me, setMe] = useState<{ lat: number; lon: number } | null>(null)
  const [query, setQuery] = useState("")
  const [open, setOpen] = useState<string | null>(null)
  const [drawn, setDrawn] = useState(true)

  const load = useCallback(async () => {
    const r = await placesDoor(lang)
    setFailed(!r.ok)
    if (r.ok) setData({ places: r.places ?? [], areas: r.areas ?? [], alone: r.alone !== false })
  }, [lang])
  useEffect(() => { void load(); setOpen(new URLSearchParams(window.location.search).get("open")) }, [load])
  // how far they are — only when this bot already has the phone's point: nobody is asked for it here
  useEffect(() => { let live = true; void currentPoint({ silent: true }).then((p) => { if (live && typeof p !== "string") setMe({ lat: p.lat, lon: p.lon }) }); return () => { live = false } }, [])

  const places = useMemo(() => data?.places ?? [], [data])
  const daily = places.filter((p) => p.kind !== "other").sort((a, b) => (a.kind === b.kind ? 0 : a.kind === "home" ? -1 : 1))
  const rest = places.filter((p) => p.kind === "other").map((p) => ({ ...p, m: me ? distanceM(me, p) : null })).sort((a, b) => (a.m === null || b.m === null ? a.name.localeCompare(b.name, lang) : a.m - b.m))
  const area = areaAt(data?.areas ?? [], me ?? daily[0] ?? places[0])
  const here = places.filter((p) => inside(area, p))
  const near = here.filter((p) => p.kind !== "other")
  const pins: Pin[] = [...here.map((p) => ({ id: p.id, lat: p.lat, lon: p.lon, look: p.kind === "other" ? ("place" as const) : p.kind })), ...(me && inside(area, me) ? [{ id: "you", ...me, look: "you" as const }] : [])]
  const to = (as?: string) => `/${lang}/tg/maps/places/new${as ? `?as=${as}` : ""}`
  const row = (p: MyPlace & { m?: number | null }, i: number) => (
    <TgRowView aside={typeof p.m === "number" ? far(p.m, lang) : null} divided={i > 0} hint={[p.shared && !data?.alone ? ui.sharedMark : null, p.address].filter(Boolean).join(" · ") || null} key={p.id} media={FACE[p.kind].icon} onPress={() => setOpen(p.id)} title={p.name} tone={FACE[p.kind].tone} />
  )
  const searching = query.trim().length > 0
  const hits = searching ? findSaved(places, query, me).slice(0, 20) : []
  const window1 = places.find((p) => p.id === open) ?? null
  const missing = (["home", "work"] as const).filter((k) => !daily.some((p) => p.kind === k && p.mine))

  return (
    <div className="flex min-h-dvh flex-col gap-5" data-app-column="" data-block="tg-places">
      <TgHead back={{ href: `/${lang}/tg/maps`, label: ui.back }} line={data ? (places.length ? plural(ui.count, places.length, lang) : ui.none) : failed ? null : ui.loading} title={ui.title} />
      <div className="flex flex-1 flex-col gap-6 px-3" data-block="tg-places-body">
        {failed ? <TgNote>{ui.failed}</TgNote> : null}
        {places.length >= MANY ? (
          <InputGroup className="h-12 rounded-xl border-0 bg-[var(--tg-card)] px-1 shadow-none" data-block="tg-places-search">
            <InputGroupAddon><Search aria-hidden className="size-5" /></InputGroupAddon>
            <InputGroupInput aria-label={ui.search} className="text-[length:var(--fs-body)] md:text-[length:var(--fs-body)]" onChange={(e) => setQuery(e.target.value)} placeholder={ui.search} type="search" value={query} />
          </InputGroup>
        ) : null}
        {!data ? null : searching ? (hits.length ? <TgGroup aside={me ? ui.fromYou : null}>{hits.map(row)}</TgGroup> : <TgNote>{ui.nothing}</TgNote>) : (
          <>
            <TgGroup title={ui.daily}>
              {area && here.length && drawn ? <StreetMap base={`/${lang}/tg/api/maps/picture`} box={area.box} className="aspect-[16/10] w-full" fit={near.length ? near : here} label={ui.mapOf} lang={lang} onFail={() => setDrawn(false)} pins={pins} sea={area.sea} zoom={14} /> : null}
              {daily.map(row)}
              {missing.map((k, i) => <TgRowView divided={i > 0 || daily.length > 0} hint={k === "home" ? ui.noHomeHint : ui.noWorkHint} href={to(k)} key={k} media={FACE[k].icon} title={k === "home" ? ui.noHome : ui.noWork} tone="gray" />)}
            </TgGroup>
            {rest.length ? <TgGroup aside={me ? ui.fromYou : null} title={ui.rest}>{rest.map(row)}</TgGroup> : null}
            <TgNote>{data.alone ? ui.foot : ui.footTwo}</TgNote>
          </>
        )}
        {data ? <TgDock name="tg-places"><Link className={cn(buttonVariants(), "h-12 w-full rounded-xl text-[length:var(--fs-body)]")} href={to()}>{ui.add}</Link></TgDock> : null}
      </div>
      {window1 ? <PlaceWindow alone={data?.alone ?? true} area={inside(areaAt(data?.areas ?? [], window1), window1) ? areaAt(data?.areas ?? [], window1) : null} dialogUi={dialogUi} key={window1.id} lang={lang} onClose={() => setOpen(null)} onDone={() => { setOpen(null); void load() }} place={window1} ui={ui} /> : null}
    </div>
  )
}
