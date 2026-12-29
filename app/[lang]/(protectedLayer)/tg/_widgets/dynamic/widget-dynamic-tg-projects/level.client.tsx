"use client"
// @local — one level of the Mini App's Projects tree below an item (node step 912-2; Roma, Telegram 3614): the same screen at any depth
// — the three numbers on top, 917: the four orders of every screen (🔥 Актуальные first · 🕘 Последние · 📈 Популярные · 📍 Рядом, sorted
// by the server with the shared rule), then the list: a folder by its name, a chat with its date, a chip when it waits or is finished, and its newest words. Drawn at
// once with spinners in the numbers and skeleton rows in the list; the data comes from the tree's door `tg/api/level` after the screen is shown («вместо цифр вращаются
// индикаторы загрузки»), ten rows a page, the next ten when the end of the list comes into view (3635: «ленивая загрузка по 10 записей»).
// 916: a folder shows the status marks of every file below it; a file only its red mark when it is overdue (its chip says the rest).

import { useCallback, useEffect, useRef, useState } from "react"
import type { AppDialogUi } from "@/components/dialog/app-dialog.i18n"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { ItemGroup } from "@/components/ui/item"
import { Skeleton } from "@/components/ui/skeleton"
import { useClock } from "@/lib/clock.client"
import { cn } from "@/lib/utils"
import { TgRowView } from "@/components/tg/tg-row"
import { DEFAULT_SORT, type SortKey } from "../../../_libs/sort-order"
import type { Numbers, TreeRow } from "../../../_libs/threads"
import { TgAddNode } from "./add-node.client"
import { TgMarks } from "./marks.client"
import { TgNumbers } from "./numbers.client"
import { distanceWords, nearQuery, TgNearDialog, TgNearLine, useNear } from "./near.client"
import { TgSortTabs } from "./sorts.client"
import type { TreeUi } from "./ui.i18n"
import { whenOf } from "@/_tools/thread-timeline/types/when"

/** The English step an older template kept for a matter quieted with no words (lib/projects/next.mjs `OLD_QUIET`, ✗ 2026-12-22): the row
 *  says it in the person's language. A copy of the words, not an import — next.mjs reads the calendar's files on the server. */
const OLD_QUIET = "quiet: no reminders until a time is set again"
/** The same class: an agent's state change with no words kept «state: <state>» — the row says the state's own word. */
const OLD_STATE = /^state: (open|waiting|done|cancelled)$/

/** A row's line in the person's language: the old English steps above become their words, every other line stays as written. */
const lineWords = (line: string, ui: TreeUi): string => {
  if (line === OLD_QUIET) return ui.quiet
  const state = OLD_STATE.exec(line)?.[1] as keyof TreeUi["states"] | undefined
  return state ? ui.states[state] : line
}

type Page = { ok?: boolean; numbers?: Numbers; rows?: TreeRow[]; next?: number | null }

/** Rows on their way: the first ones, and the next ten while a finger goes down (Roma, 2026-12-23, Telegram 3973: a skeleton at every change of a
 *  list, never an empty place or a lone wheel). */
const WaitRows = ({ divided = false }: { divided?: boolean }) => (
  <>
    {[0, 1, 2].map((i) => (
      <div className={cn("relative flex min-h-14 flex-col justify-center gap-2 px-4 py-2.5", divided && "before:absolute before:top-0 before:right-0 before:left-4 before:h-px before:bg-border")} data-block="tg-level-skeleton" key={i}>
        <Skeleton className={cn("h-3.5", ["w-3/5", "w-1/2", "w-7/12"][i])} />
        <Skeleton className={cn("h-3", ["w-5/6", "w-2/3", "w-3/4"][i])} />
      </div>
    ))}
  </>
)

export function TgLevel({ lang, at, base, place, ui, dialogUi }: { lang: string; at: string; base: string; place: string; ui: TreeUi; dialogUi: AppDialogUi }) {
  useClock() // its hours are drawn again when the clock is changed
  const [numbers, setNumbers] = useState<Numbers | null>(null)
  const [rows, setRows] = useState<TreeRow[] | null>(null)
  const [next, setNext] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const [sort, setSort] = useState<SortKey>(DEFAULT_SORT)
  const [nearOpen, setNearOpen] = useState(false)
  // 917: «Рядом» — the person's point at the press; the door gets it with every page of this order
  const near = useNear(lang)
  const nq = nearQuery(near)
  const asking = useRef<string | null>(null)
  const end = useRef<HTMLDivElement | null>(null)

  /** One page: the first one replaces the list (and brings the numbers), the next ones are added under it. */
  const load = useCallback(async (offset: number, order: SortKey) => {
    const key = `${order}:${offset}`
    if (asking.current === key) return
    asking.current = key
    setBusy(true)
    setFailed(false)
    try {
      const r = await fetch(`/${lang}/tg/api/level?at=${encodeURIComponent(at)}&sort=${order}&offset=${offset}${order === "near" ? nq : ""}`, { cache: "no-store" })
      const j = (await r.json()) as Page
      if (asking.current !== key) return
      if (!j.ok || !j.rows) throw new Error("no page")
      if (j.numbers) setNumbers(j.numbers)
      setRows((before) => (offset === 0 || !before ? j.rows ?? [] : [...before, ...(j.rows ?? [])]))
      setNext(j.next ?? null)
    } catch {
      if (asking.current === key) setFailed(true)
    } finally {
      if (asking.current === key) { asking.current = null; setBusy(false) }
    }
  }, [lang, at, nq])

  const again = useCallback((order: SortKey) => { setRows(null); setNext(null); void load(0, order) }, [load])
  useEffect(() => { void load(0, DEFAULT_SORT) }, []) // eslint-disable-line react-hooks/exhaustive-deps -- the first page once; an order reloads itself
  useEffect(() => { if (sort === "near" && near.point) again("near") }, [nq]) // eslint-disable-line react-hooks/exhaustive-deps -- a new point or choice
  useEffect(() => {
    const refresh = () => { setNumbers(null); again(sort) }
    window.addEventListener("tg-refresh", refresh)
    return () => window.removeEventListener("tg-refresh", refresh)
  }, [again, sort])
  useEffect(() => {
    const el = end.current
    if (!el || next === null) return
    const seen = new IntersectionObserver((list) => { if (list.some((x) => x.isIntersecting)) void load(next, sort) }, { rootMargin: "200px" })
    seen.observe(el)
    return () => seen.disconnect()
  }, [next, sort, load])

  // 971-6 (Roma 1322: «…узнаваемую карточку»): a matter's drawn cover at its row's start — decorative, the title names it. A plain
  // element, never a component made in the render: the picture keeps its node from one render to the next.
  // eslint-disable-next-line @next/next/no-img-element
  const cover = (media: string) => <img alt="" data-block="tg-level-cover" decoding="async" draggable={false} loading="lazy" src={`/${lang}/tg/api/artifact?media=${encodeURIComponent(media)}`} />
  const Distance = ({ m }: { m: number }) => <span className="text-[length:var(--fs-small)] font-semibold text-primary tabular-nums" data-block="tg-level-distance">{distanceWords(m, lang, ui.near)}</span>
  const chip = (r: TreeRow) => (r.state === "waiting" || r.state === "done" || r.state === "cancelled" ? ui.states[r.state] : null)

  return (
    <div className="flex flex-col gap-5" data-block="tg-level" data-tg-level={rows ? "ready" : failed ? "failed" : "loading"}>
      <TgNumbers lang={lang} numbers={numbers} ui={ui.numbers} />
      <TgSortTabs onActivePress={(k) => { if (k === "near") setNearOpen(true) }} onChange={(v) => { setSort(v); if (v === "near" && !near.point) void near.ask(); else again(v) }} ui={ui} value={sort} />
      {sort === "near" ? <TgNearLine near={near} ui={ui.near} /> : null}
      <TgNearDialog dialogUi={dialogUi} lang={lang} near={near} onOpenChange={setNearOpen} open={nearOpen} ui={ui.near} />
      {failed ? <Alert data-block="tg-level-failed"><AlertDescription>{ui.failed}</AlertDescription></Alert> : null}
      <ItemGroup className="overflow-hidden rounded-xl bg-[var(--tg-card)]" data-block="tg-level-list">
        {!rows && !failed ? <WaitRows /> : null}
        {/* «＋ Добавить» opens the list: with ten rows a page the end of a long list is never reached (Roma 3635) */}
        {rows ? <TgAddNode at={at} dialogUi={dialogUi} divided={false} lang={lang} onAdded={() => { setNumbers(null); again(sort) }} place={place} ui={ui.add} /> : null}
        {rows && !rows.length ? <p className="relative px-4 py-3.5 text-[length:var(--fs-small)] text-muted-foreground leading-normal before:absolute before:top-0 before:right-0 before:left-4 before:h-px before:bg-border" data-block="tg-level-empty">{ui.empty}</p> : null}
        {(rows ?? []).map((r) => r.kind === "folder" ? (
          <TgRowView divided href={`${base}/${r.id}`} key={r.id} marks={sort === "near" && typeof r.distance === "number" ? <Distance m={r.distance} /> : <TgMarks marks={r.marks} ui={ui.marks} />} title={r.title} />
        ) : (
          <TgRowView dim={r.state === "done" || r.state === "cancelled"} divided href={`${base}/${r.id}`} key={r.id} marks={sort === "near" && typeof r.distance === "number" ? <Distance m={r.distance} /> : r.marks?.overdue ? <TgMarks marks={r.marks} ui={ui.marks} /> : null} media={r.cover ? cover(r.cover) : undefined} picture={Boolean(r.cover)} stamp={whenOf(r.when, lang, ui.yesterday)} title={r.title}>
            {chip(r) || r.line ? (
              <span className="flex min-w-0 items-center gap-1.5 text-[length:var(--fs-small)] text-muted-foreground" data-block="tg-level-line">
                {chip(r) ? <Badge data-block="lcrl8" variant="secondary">{chip(r)}</Badge> : null}
                {r.line ? <span className="min-w-0 truncate">{lineWords(r.line, ui)}</span> : null}
              </span>
            ) : null}
          </TgRowView>
        ))}
        {rows && next !== null ? <div aria-busy={busy} data-block="tg-level-more" ref={end}><WaitRows divided /></div> : null}
      </ItemGroup>
    </div>
  )
}
