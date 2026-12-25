"use client"
// @local — the four orders of the Mini App's Projects on every screen (node step 917; Roma, Telegram 4032: «они должны существовать всегда
// и везде … по умолчанию … актуальные … последние … рядом … четыре кнопки уже не поместится … заменять иконками»; the mock approved in
// 4043): 🔥 Актуальные · 🕘 Последние · 📈 Популярные · 📍 Рядом — shadcn Tabs, every tab an icon, the active one with its label too.
// `TgSortTabs` is the switch itself (the level draws it with its own state), `TgPlaceSortTabs` and `TgOrderedRows` are bound to a
// screen's `TgPlaceData`: the rows drawn on the server are put in the chosen order by the shared rule (`_libs/sort-order.ts`).

import { ChevronDown, Flame, History, MapPin, TrendingUp, type LucideIcon } from "lucide-react"
import { type ReactNode, useState } from "react"
import type { AppDialogUi } from "@/components/dialog/app-dialog.i18n"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import { TgPillTabs } from "../../../_components/tg-pill-tabs.client"
import { orderKeys, SORT_KEYS, type SortKey } from "../../../_libs/sort-order"
import { usePlaceData } from "./marks.client"
import { TgNearDialog, TgNearLine } from "./near.client"
import type { TreeUi } from "./ui.i18n"

const ICON: Record<SortKey, LucideIcon> = { actual: Flame, last: History, popular: TrendingUp, near: MapPin }

/** `onActivePress` — a press on the tab already chosen (Roma 4034: a second press on «Рядом» opens its small window); the strip itself —
 *  `TgPillTabs` (918: «Geo» draws its circles with it too). */
export function TgSortTabs({ value, onChange, ui, onActivePress }: { value: SortKey; onChange: (s: SortKey) => void; ui: TreeUi; onActivePress?: (s: SortKey) => void }) {
  const items = SORT_KEYS.map((k) => {
    const Icon = ICON[k]
    return {
      key: k, label: ui.sorts[k], short: <Icon aria-hidden className="size-[18px]" />,
      long: <><Icon aria-hidden className="size-[18px]" /><span className="truncate">{ui.sorts[k]}</span>{k === "near" ? <ChevronDown aria-hidden className="size-3.5 opacity-60" /> : null}</>,
    }
  })
  return <div data-block="tg-sorts"><TgPillTabs items={items} label={ui.sortLabel} onActivePress={onActivePress} onChange={onChange} value={value} /></div>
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

/** Four rows on their way, as high as `TgRow`. */
function RowsWait() {
  return (
    <div aria-busy="true" className="flex flex-col" data-block="tg-ordered-wait">
      {Array.from({ length: 4 }, (_, i) => (
        <div className="flex h-[4.125rem] items-center gap-3 px-4" data-block="tg-ordered-wait-row" key={i}>
          <Skeleton className="size-9 shrink-0 rounded-[10px]" />
          <div className="flex flex-1 flex-col gap-1.5" data-block="tg-ordered-wait-words"><Skeleton className="h-3.5 w-2/5" /><Skeleton className="h-3 w-3/5" /></div>
        </div>
      ))}
    </div>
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
  // 1013: the home shows only what holds something — until that is known, a few places for rows. ✗ all fifty stood here and fell to five
  if (only && !stats && !place?.silent) return <RowsWait />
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
