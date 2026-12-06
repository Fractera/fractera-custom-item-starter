"use client"
// @local — the status marks of the Mini App's Projects (node step 916; Roma, Telegram 3997: «раздел должен иметь индикацию … серый …
// зелёный … оранжевый … красный»; 4004: marks on the left shift the title — no; 4007: variant A, pills on the right, like iOS unread
// counts and Vercel's Badge). Bound to this widget: `TgMarks` draws a row's pills (red overdue, orange in progress, green done; one grey 0
// when nothing is below), `TgPlaceData` asks the tree's door once for a screen's numbers and its rows' stats and holds the screen's order
// (917: one of four, «Актуальные» by default), `TgRowMarks` is a row's pills from that answer. Until the answer comes a row shows
// nothing — the title never moves.

import { createContext, type ReactNode, useContext, useEffect, useState } from "react"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { DEFAULT_SORT, type RowStats, type SortKey } from "../../../_libs/sort-order"
import type { Marks, Numbers } from "../../../_libs/threads"
import { distanceWords, nearQuery, type NearState, useNear } from "./near.client"
import type { TreeUi } from "./ui.i18n"

const KINDS = ["overdue", "active", "done"] as const
/** The tile tokens of the Mini App (styles/globals.css, `--tg-tile-*`) — the same red, orange and green as its icons. */
const TONE: Record<(typeof KINDS)[number] | "none", string> = {
  overdue: "bg-(--tg-tile-red)",
  active: "bg-(--tg-tile-orange)",
  done: "bg-(--tg-tile-green)",
  none: "bg-(--tg-tile-gray) opacity-60",
}
const PILL = "h-5 min-w-5 px-1.5 py-0 font-semibold text-(--tg-tile-fg) text-[length:var(--fs-eyebrow)] leading-none tabular-nums"

/** A row's pills; `marks` absent — not answered yet, nothing is drawn. */
export function TgMarks({ marks, ui }: { marks: Marks | null | undefined; ui: TreeUi["marks"] }) {
  if (!marks) return null
  const on = KINDS.filter((k) => marks[k] > 0)
  const label = on.length ? on.map((k) => ui[k].replace("{n}", String(marks[k]))).join(", ") : ui.none
  return (
    <span aria-label={label} className="flex items-center gap-1" data-block="tg-marks" role="img">
      {on.length
        ? on.map((k) => <Badge aria-hidden className={cn(PILL, TONE[k])} data-block="tg-mark" key={k}>{marks[k]}</Badge>)
        : <Badge aria-hidden className={cn(PILL, TONE.none)} data-block="tg-mark-none">0</Badge>}
    </span>
  )
}

type PlaceData = { lang: string; numbers: Numbers | null; stats: Record<string, RowStats> | null; sort: SortKey; setSort: (s: SortKey) => void; near: NearState }
const Place = createContext<PlaceData | null>(null)

/** One question to the tree's door for a screen (`at` — a section, a group, or `projects` for the home): its numbers and its rows' stats;
 *  and the screen's order, «Актуальные» at every opening (Roma, Telegram 4032). */
export function TgPlaceData({ lang, at, children }: { lang: string; at: string; children: ReactNode }) {
  const [data, setData] = useState<{ numbers: Numbers | null; stats: Record<string, RowStats> | null }>({ numbers: null, stats: null })
  const [sort, setSortState] = useState<SortKey>(DEFAULT_SORT)
  const near = useNear(lang)
  // 917: «Рядом» asks where the person is at its first press; the rows' distances come with the next answer of the door
  const setSort = (s: SortKey) => { setSortState(s); if (s === "near" && !near.point) void near.ask() }
  const q = sort === "near" ? nearQuery(near) : ""
  useEffect(() => {
    let live = true
    fetch(`/${lang}/tg/api/level?at=${encodeURIComponent(at)}${q}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((j: { ok?: boolean; numbers?: Numbers; stats?: Record<string, RowStats> }) => {
        if (live && j.ok) setData({ numbers: j.numbers ?? null, stats: j.stats ?? null })
      })
      .catch(() => null)
    return () => { live = false }
  }, [lang, at, q])
  return <Place.Provider value={{ lang, ...data, sort, setSort, near }}>{children}</Place.Provider>
}

/** The screen's answer, for its numbers (null outside `TgPlaceData`). */
export const usePlaceData = () => useContext(Place)

/** A row's pills from its screen's answer — `k` the row's group or item slug; in «Рядом» its distance instead, when it has a place. */
export function TgRowMarks({ k, ui }: { k: string; ui: TreeUi }) {
  const place = usePlaceData()
  const s = place?.stats?.[k]
  if (place?.sort === "near" && typeof s?.distance === "number") {
    return <span className="text-[length:var(--fs-small)] font-semibold text-primary tabular-nums" data-block="tg-row-distance">{distanceWords(s.distance, place.lang, ui.near)}</span>
  }
  return <TgMarks marks={s ? { overdue: s.overdue, active: s.active, done: s.done } : null} ui={ui.marks} />
}
