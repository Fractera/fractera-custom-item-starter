"use client"
// @local — one level of the Mini App's Projects tree below an item (node step 912-2; Roma, Telegram 3614): the same screen at any depth
// — the three numbers on top, the sorts «Новые · Активные · Срочные» (the rules are provisional until Roma's word, sorted by the
// server), then the list: a folder by its name, a chat with its date, a chip when it waits or is finished, and its newest words. Drawn at
// once with spinners and a skeleton; the data comes from the tree's door `tg/api/level` after the screen is shown («вместо цифр вращаются
// индикаторы загрузки»), ten rows a page, the next ten when the end of the list comes into view (3635: «ленивая загрузка по 10 записей»).
// 916: a folder shows the status marks of every file below it; a file only its red mark when it is overdue (its chip says the rest).

import { useCallback, useEffect, useRef, useState } from "react"
import type { AppDialogUi } from "@/components/dialog/app-dialog.i18n"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { ItemGroup } from "@/components/ui/item"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"
import { TgRowView } from "../../../_components/tg-row"
import type { Numbers, Sort, TreeRow } from "../../../_libs/threads"
import { TgAddNode } from "./add-node.client"
import { TgMarks } from "./marks.client"
import { TgNumbers } from "./numbers.client"
import type { TreeUi } from "./ui.i18n"
import { whenOf } from "@/_tools/thread-timeline/types/when"

type Page = { ok?: boolean; numbers?: Numbers; rows?: TreeRow[]; next?: number | null }

export function TgLevel({ lang, at, base, place, ui, dialogUi }: { lang: string; at: string; base: string; place: string; ui: TreeUi; dialogUi: AppDialogUi }) {
  const [numbers, setNumbers] = useState<Numbers | null>(null)
  const [rows, setRows] = useState<TreeRow[] | null>(null)
  const [next, setNext] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const [sort, setSort] = useState<Sort>("fresh")
  const asking = useRef<string | null>(null)
  const end = useRef<HTMLDivElement | null>(null)

  /** One page: the first one replaces the list (and brings the numbers), the next ones are added under it. */
  const load = useCallback(async (offset: number, order: Sort) => {
    const key = `${order}:${offset}`
    if (asking.current === key) return
    asking.current = key
    setBusy(true)
    setFailed(false)
    try {
      const r = await fetch(`/${lang}/tg/api/level?at=${encodeURIComponent(at)}&sort=${order}&offset=${offset}`, { cache: "no-store" })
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
  }, [lang, at])

  const again = useCallback((order: Sort) => { setRows(null); setNext(null); void load(0, order) }, [load])
  useEffect(() => { void load(0, "fresh") }, [load])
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

  const chip = (r: TreeRow) => (r.state === "waiting" || r.state === "done" || r.state === "cancelled" ? ui.states[r.state] : null)

  return (
    <div className="flex flex-col gap-5" data-block="tg-level" data-tg-level={rows ? "ready" : failed ? "failed" : "loading"}>
      <TgNumbers numbers={numbers} ui={ui.numbers} />
      <Tabs data-block="bz3ix" onValueChange={(v) => { setSort(v as Sort); again(v as Sort) }} value={sort}>
        <TabsList aria-label={ui.sortLabel} className="grid h-9 w-full grid-cols-3">
          <TabsTrigger value="fresh">{ui.sorts.fresh}</TabsTrigger>
          <TabsTrigger value="active">{ui.sorts.active}</TabsTrigger>
          <TabsTrigger value="urgent">{ui.sorts.urgent}</TabsTrigger>
        </TabsList>
      </Tabs>
      {failed ? <Alert data-block="tg-level-failed"><AlertDescription>{ui.failed}</AlertDescription></Alert> : null}
      <ItemGroup className="overflow-hidden rounded-xl bg-[var(--tg-card)]" data-block="tg-level-list">
        {!rows && !failed ? [0, 1, 2].map((i) => (
          <div className="flex min-h-14 flex-col justify-center gap-2 px-4 py-2.5" data-block="tg-level-skeleton" key={i}>
            <Skeleton className={cn("h-3.5", ["w-3/5", "w-1/2", "w-7/12"][i])} />
            <Skeleton className={cn("h-3", ["w-5/6", "w-2/3", "w-3/4"][i])} />
          </div>
        )) : null}
        {/* «＋ Добавить» opens the list: with ten rows a page the end of a long list is never reached (Roma 3635) */}
        {rows ? <TgAddNode at={at} dialogUi={dialogUi} divided={false} lang={lang} onAdded={() => { setNumbers(null); again(sort) }} place={place} ui={ui.add} /> : null}
        {rows && !rows.length ? <p className="relative px-4 py-3.5 text-[length:var(--fs-small)] text-muted-foreground leading-normal before:absolute before:top-0 before:right-0 before:left-4 before:h-px before:bg-border" data-block="tg-level-empty">{ui.empty}</p> : null}
        {(rows ?? []).map((r) => r.kind === "folder" ? (
          <TgRowView divided href={`${base}/${r.id}`} key={r.id} marks={<TgMarks marks={r.marks} ui={ui.marks} />} title={r.title} />
        ) : (
          <TgRowView dim={r.state === "done" || r.state === "cancelled"} divided href={`${base}/${r.id}`} key={r.id} marks={r.marks?.overdue ? <TgMarks marks={r.marks} ui={ui.marks} /> : null} stamp={whenOf(r.when, lang, ui.yesterday)} title={r.title}>
            {chip(r) || r.line ? (
              <span className="flex min-w-0 items-center gap-1.5 text-[length:var(--fs-small)] text-muted-foreground" data-block="tg-level-line">
                {chip(r) ? <Badge data-block="lcrl8" variant="secondary">{chip(r)}</Badge> : null}
                {r.line ? <span className="min-w-0 truncate">{r.line}</span> : null}
              </span>
            ) : null}
          </TgRowView>
        ))}
        {rows && next !== null ? (
          <div className="flex h-12 items-center justify-center text-muted-foreground" data-block="tg-level-more" ref={end}>
            {busy ? <Spinner aria-label={ui.numbers.loading} className="size-5" /> : null}
          </div>
        ) : null}
      </ItemGroup>
    </div>
  )
}
