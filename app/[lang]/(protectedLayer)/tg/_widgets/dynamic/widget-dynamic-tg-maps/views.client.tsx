"use client"
// @local — the four faces of «Карты» (core step 996; the stills Roma agreed, Telegram 3707–3712): nothing yet · the choice by weight · the
// loading · my maps. Presentational: the state and the door — maps.client.tsx. Bound to this widget.

import { Check, Map as MapIcon, MapPin, Search as SearchIcon, X } from "lucide-react"
import { useState } from "react"
import { StreetMap } from "@/components/maps/street-map.client"
import { TgGroup, TgNote, TgRow, TgRows } from "@/components/tg/tg-list.client"
import { TgRowView } from "@/components/tg/tg-row"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"
import { Progress } from "@/components/ui/progress"
import { Spinner } from "@/components/ui/spinner"
import { H3, Small } from "@/components/ui/typography"
import { sizeWords, whyWords } from "@/lib/maps/words.mjs"
import { fill, plural } from "../../../_libs/words"
import type { Area, Search } from "./door.client"
import type { MapsUi } from "./ui.i18n"

type Common = { lang: string; ui: MapsUi }

export function AreaField({ ui, value, hint, onChange, onEnter }: { ui: MapsUi; value: string; hint: string; onChange: (v: string) => void; onEnter: () => void }) {
  return (
    <InputGroup className="h-12 rounded-xl border-0 bg-[var(--tg-card)] px-1 shadow-none" data-block="tg-maps-field">
      <InputGroupAddon><SearchIcon aria-hidden className="size-5" /></InputGroupAddon>
      <InputGroupInput aria-label={hint} className="text-[length:var(--fs-body)] md:text-[length:var(--fs-body)]" enterKeyHint="search" onChange={(e) => onChange(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") onEnter() }} placeholder={hint} value={value} />
      {value ? <InputGroupAddon align="inline-end"><InputGroupButton aria-label={ui.clear} onClick={() => onChange("")} size="icon-sm"><X aria-hidden /></InputGroupButton></InputGroupAddon> : null}
    </InputGroup>
  )
}

export function AroundRow({ ui, waiting, onPress }: { ui: MapsUi; waiting: boolean; onPress: () => void }) {
  return (
    <TgGroup>
      <TgRowView hint={waiting ? ui.pointWait : ui.aroundHint} media={waiting ? <Spinner className="size-[18px]" /> : <MapPin aria-hidden className="size-[18px]" />} onPress={onPress} title={ui.around} tone="pink" />
    </TgGroup>
  )
}

/** The rule first, then the field: the smallest area that is enough (Roma, 3703). */
export function Rule({ ui }: { ui: MapsUi }) {
  return (
    <div className="flex flex-col gap-1.5 px-4 pb-1" data-block="tg-maps-rule">
      <H3 data-block="mps1h">{ui.ruleTitle}</H3>
      <Small data-block="mps1s">{ui.ruleText}</Small>
    </div>
  )
}

export const Exact = ({ ui }: { ui: MapsUi }) => <TgGroup title={ui.exact}><TgRows rows={ui.exactRows} /></TgGroup>

/** «Весь остров», «Город, Великобритания», «Примерно 30 на 30 км» — what the area is, in a few words. */
function lineOf(a: Area, { lang, ui }: Common): string {
  if (a.kind === "around" && a.box) return fill(ui.aroundSize, { km: Math.round((a.box[3] - a.box[1]) * 111) })
  const kind = ui.kinds[a.kind ?? ""] ?? null
  let country: string | null = null
  try { country = a.country ? new Intl.DisplayNames([lang], { type: "region" }).of(a.country) ?? null : null } catch { /* a code nobody knows */ }
  return [kind, country].filter(Boolean).join(", ")
}
/** An island is looked at whole, in its sea; a city fills the frame. */
export const seaOf = (a: Area) => a.kind === "island" || a.kind === "island group"
/** A square is «around me» only by the phone's point; by words it carries the town's name. A kept area has its name already. */
export const nameOf = (a: Area, ui: MapsUi) => (a.kind !== "around" || !a.via ? a.name : a.via === "point" ? ui.aroundTitle : fill(ui.aroundTown, { name: a.name }))

/** The choice: every area with its weight against the heaviest one — the eye chooses before it reads the megabytes. The credit of the names
 *  is the licence of the list (GeoNames, CC BY 4.0), never a decoration to remove. */
export function Pick({ lang, ui, search, chosen, onPick }: Common & { search: Search; chosen: Area | null; onPick: (id: string) => void }) {
  if (search.busy || !search.found) return <TgNote><span className="flex items-center gap-2.5" data-block="tg-maps-searching"><Spinner className="size-4" />{ui.searching}</span></TgNote>
  if (search.away) return <TgNote>{search.away === "none" ? ui.noEngine : ui.silent}</TgNote>
  if (!search.found.length) return <TgNote>{ui.notFound}</TgNote>
  const heaviest = Math.max(1, ...search.found.map((a) => a.bytes ?? 0))
  // «все острова» is said only when they stand in the list too
  const more = chosen?.kind === "island" && search.found.some((a) => a.kind === "island group") ? ui.moreIslands : ui.moreAny
  const advice = `${ui.enough[chosen?.kind ?? ""] ?? ui.smallest} ${more}` // no name in it: a town's name is not declined by code
  return (
    <TgGroup aside={ui.pickAside} foot={<div className="flex flex-col gap-1.5 px-4 text-muted-foreground" data-block="tg-maps-foot"><p className="text-[length:var(--fs-small)] leading-normal" data-block="tg-maps-advice">{advice}</p><p className="text-xs" data-block="tg-maps-names">{ui.namesFrom}</p></div>} title={ui.pick}>
      {search.found.map((a, i) => {
        const on = a.id === chosen?.id
        return (
          <TgRowView
            divided={i > 0}
            hint={lineOf(a, { lang, ui })}
            key={a.id}
            marks={on ? <Check aria-label={ui.chosen} className="size-5 text-primary" /> : <span aria-hidden className="size-5" />}
            onPress={() => onPick(a.id)}
            pressed={on}
            stamp={sizeWords(a.bytes, lang) ?? "…"}
            title={nameOf(a, ui)}
          >
            <Progress aria-hidden className={`mt-2 h-1.5 bg-muted ${on ? "" : "[&>[data-slot=progress-indicator]]:bg-muted-foreground/45"}`} value={a.bytes ? Math.max(3, (a.bytes / heaviest) * 100) : 0} />
          </TgRowView>
        )
      })}
    </TgGroup>
  )
}

/** One area on its way: how much of it is here, how long it still takes — by its own speed on this screen, never a promise before it is known. */
export function LoadingRow({ lang, ui, area, divided, onPress }: Common & { area: Area; divided: boolean; onPress: () => void }) {
  const [start, setStart] = useState<{ percent: number; at: number } | null>(null)
  const [now, setNow] = useState<{ percent: number; at: number } | null>(null)
  // the moment of a new percent, kept while rendering it (React's own way for a value that follows a prop)
  if (area.percent > 0 && now?.percent !== area.percent) { const p = { percent: area.percent, at: Date.now() }; setNow(p); if (!start) setStart(p) }
  const speed = start && now && now.percent - start.percent >= 3 ? (now.percent - start.percent) / (now.at - start.at) : 0
  const minutes = speed > 0 ? (100 - area.percent) / speed / 60_000 : null
  const left = minutes === null ? null : minutes < 0.75 ? ui.leftSoon : plural(ui.left, Math.max(1, Math.round(minutes)), lang)
  const all = sizeWords(area.bytes, lang)
  const done = all && area.bytes ? fill(ui.progress, { done: Math.round((area.bytes * area.percent) / 100_000_000), all }) : null
  return (
    <TgRowView divided={divided} hint={area.percent === 0 ? ui.queued : [done, left].filter(Boolean).join(", ")} onPress={onPress} pressed={false} stamp={`${area.percent} %`} title={area.name}>
      <Progress aria-label={area.name} className="mt-2 h-1.5" value={area.percent} />
    </TgRowView>
  )
}

const dayOf = (date: string | null, lang: string) => (date ? new Intl.DateTimeFormat(lang, { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`)) : null)
export function stateLine(a: Area, { lang, ui }: Common): string {
  if (a.state === "failed") return fill(ui.failedRow, { why: whyWords(a.why, lang) })
  if (a.state === "gone") return ui.goneRow
  const day = dayOf(a.date, lang)
  return day ? fill(ui.dated, { date: day }) : ""
}

/** My maps: the newest ready one drawn above, every one a row that opens its window. */
export function Mine({ lang, ui, areas, onOpen }: Common & { areas: Area[]; onOpen: (id: string) => void }) {
  const [drawn, setDrawn] = useState(true)
  const top = areas.find((a) => a.state === "ready") ?? null
  const all = areas.reduce((n, a) => n + (a.state === "ready" ? a.bytes ?? 0 : 0), 0)
  return (
    <TgGroup aside={sizeWords(all, lang)} title={ui.mine}>
      {top && drawn ? <StreetMap base={`/${lang}/tg/api/maps/picture`} box={top.box} className="aspect-[16/10] w-full" eye={top.eye} label={fill(ui.mapOf, { name: top.name })} lang={lang} onFail={() => setDrawn(false)} sea={seaOf(top)} /> : null}
      {areas.map((a, i) => (
        <TgRowView
          aside={a.state === "ready" ? sizeWords(a.bytes, lang) : null}
          divided={i > 0}
          hint={stateLine(a, { lang, ui })}
          key={a.id}
          media={<MapIcon aria-hidden className="size-[18px]" />}
          onPress={() => onOpen(a.id)}
          title={a.name}
          tone={a.state === "ready" ? "green" : "gray"}
        />
      ))}
    </TgGroup>
  )
}
