"use client"
// @local — the four orders of the Mini App's Projects on every screen (node step 917; Roma, Telegram 4032: «они должны существовать всегда
// и везде … по умолчанию … актуальные … последние … рядом … четыре кнопки уже не поместится … заменять иконками»; the mock approved in
// 4043): 🔥 Актуальные · 🕘 Последние · 📈 Популярные · 📍 Рядом — shadcn Tabs, every tab an icon, the active one with its label too.
// `TgSortTabs` is the switch itself (the level draws it with its own state), `TgPlaceSortTabs` and `TgOrderedRows` are bound to a
// screen's `TgPlaceData`: the rows drawn on the server are put in the chosen order by the shared rule (`_libs/sort-order.ts`).

import { ChevronDown, Flame, History, MapPin, TrendingUp, type LucideIcon } from "lucide-react"
import { type ReactNode, useRef, useState } from "react"
import type { AppDialogUi } from "@/components/dialog/app-dialog.i18n"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"
import { isSort, orderKeys, SORT_KEYS, type SortKey } from "../../../_libs/sort-order"
import { usePlaceData } from "./marks.client"
import { TgNearDialog, TgNearLine } from "./near.client"
import type { TreeUi } from "./ui.i18n"

const ICON: Record<SortKey, LucideIcon> = { actual: Flame, last: History, popular: TrendingUp, near: MapPin }

/** `onActivePress` — a press on the tab already chosen (Roma 4034: a second press on «Рядом» opens its small window). 918-5: whether
 *  the tab was chosen is read when the press BEGINS (pointer or Enter/Space) — Radix chooses a tab on mousedown, so the same press's click
 *  reached the re-rendered trigger as «already chosen» and the window opened on the first press (seen live on dqtfc, 2026-12-06). */
export function TgSortTabs({ value, onChange, ui, onActivePress }: { value: SortKey; onChange: (s: SortKey) => void; ui: TreeUi; onActivePress?: (s: SortKey) => void }) {
  const pressedOn = useRef<SortKey | null>(null)
  return (
    <Tabs data-block="tg-sorts" onValueChange={(v) => { if (isSort(v)) onChange(v) }} value={value}>
      <TabsList aria-label={ui.sortLabel} className="flex h-11 w-full gap-1">
        {SORT_KEYS.map((k) => {
          const Icon = ICON[k]
          const on = k === value
          return (
            <TabsTrigger aria-label={ui.sorts[k]} className={cn("h-full gap-1.5 transition-[flex-grow] duration-200 motion-reduce:transition-none", on ? "flex-[2.6]" : "flex-1")} key={k} onClick={() => { if (pressedOn.current === k) onActivePress?.(k); pressedOn.current = null }} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") pressedOn.current = on ? k : null }} onPointerDown={() => { pressedOn.current = on ? k : null }} value={k}>
              <Icon aria-hidden className="size-[18px]" />
              {on ? <span className="truncate">{ui.sorts[k]}</span> : null}
              {on && k === "near" ? <ChevronDown aria-hidden className="size-3.5 opacity-60" /> : null}
            </TabsTrigger>
          )
        })}
      </TabsList>
    </Tabs>
  )
}

/** The switch of a screen's `TgPlaceData`, with «Ты здесь» and the small window of «Рядом». */
export function TgPlaceSortTabs({ ui, dialogUi }: { ui: TreeUi; dialogUi: AppDialogUi }) {
  const place = usePlaceData()
  const [open, setOpen] = useState(false)
  if (!place) return null
  return (
    <>
      <TgSortTabs onActivePress={(k) => { if (k === "near") setOpen(true) }} onChange={place.setSort} ui={ui} value={place.sort} />
      {place.sort === "near" ? <TgNearLine near={place.near} ui={ui.near} /> : null}
      <TgNearDialog dialogUi={dialogUi} lang={place.lang} near={place.near} onOpenChange={setOpen} open={open} ui={ui.near} />
    </>
  )
}

/** Rows drawn on the server (without their hairline), put in the screen's order once its stats came (until then — as drawn); the hairline
 *  above each row but the first is drawn here, by its place in the order — under the text, past the icon when the rows have one
 *  (`media`). `pages` — each row's site pages, for «Популярные». `only` — show only the rows that hold something (the home). */
export function TgOrderedRows({ rows, only, empty, media }: { rows: { key: string; pages?: number; node: ReactNode }[]; only?: boolean; empty?: ReactNode; media?: boolean }) {
  const place = usePlaceData()
  const stats = place?.stats
    ? Object.fromEntries(rows.map((r) => [r.key, { ...(place.stats?.[r.key] ?? { overdue: 0, active: 0, done: 0, records: 0, last: null, soon: null }), pages: r.pages ?? 0 }]))
    : null
  const keys = orderKeys(rows.map((r) => r.key), stats, place?.sort ?? "actual")
  const shown = only && stats ? keys.filter((k) => (stats[k].records ?? 0) + (stats[k].pages ?? 0) > 0) : keys
  const byKey = new Map(rows.map((r) => [r.key, r.node]))
  if (only && stats && !shown.length) return <>{empty}</>
  return (
    <>
      {shown.map((k, i) => (
        <div
          className={cn("relative", i > 0 && "before:pointer-events-none before:absolute before:top-0 before:right-0 before:z-10 before:h-px before:bg-border", i > 0 && (media ? "before:left-16" : "before:left-4"))}
          data-block="tg-ordered-row"
          key={k}
        >
          {byKey.get(k)}
        </div>
      ))}
    </>
  )
}
