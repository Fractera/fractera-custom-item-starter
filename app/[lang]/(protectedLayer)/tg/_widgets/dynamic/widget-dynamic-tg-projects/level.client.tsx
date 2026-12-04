"use client"
// @local — one level of the Mini App's Projects tree below an item (node step 912-2; Roma, Telegram 3614): the same screen at any depth
// — the three numbers on top, the sorts «Новые · Активные · Срочные» (the rule is provisional until Roma's word: newest by the last
// event; active — chats in work first; urgent — the nearest Cron task first), then the list: a folder by its name, a chat with its date,
// a chip when it waits or is finished, and its newest words. Drawn at once with spinners and a skeleton; the data comes from the tree's
// door `tg/api/level` after the screen is shown («вместо цифр вращаются индикаторы загрузки до сих пор данные не будут получены»).

import { useCallback, useEffect, useMemo, useState } from "react"
import type { AppDialogUi } from "@/components/dialog/app-dialog.i18n"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ItemGroup } from "@/components/ui/item"
import { cn } from "@/lib/utils"
import { TgRowView } from "../../../_components/tg-row"
import type { Numbers, TreeRow } from "../../../_libs/threads"
import { TgAddNode } from "./add-node.client"
import { TgNumbers } from "./numbers.client"
import type { TreeUi } from "./ui.i18n"
import { whenOf } from "./when"

type Sort = "fresh" | "active" | "urgent"
const RANK: Record<string, number> = { open: 0, waiting: 0, done: 2, cancelled: 2 }
const rank = (r: TreeRow) => (r.kind === "folder" ? 1 : RANK[r.state] ?? 0)

/** The provisional rules (Roma 3614: «Принцип сортировки обсудим позже»). */
export function sorted(rows: TreeRow[], sort: Sort): TreeRow[] {
  const fresh = (a: TreeRow, b: TreeRow) => b.when - a.when
  if (sort === "active") return [...rows].sort((a, b) => rank(a) - rank(b) || fresh(a, b))
  if (sort === "urgent") return [...rows].sort((a, b) => (a.soon ?? Infinity) - (b.soon ?? Infinity) || fresh(a, b))
  return [...rows].sort(fresh)
}

export function TgLevel({ lang, at, base, place, ui, dialogUi }: { lang: string; at: string; base: string; place: string; ui: TreeUi; dialogUi: AppDialogUi }) {
  const [data, setData] = useState<{ numbers: Numbers; rows: TreeRow[] } | null>(null)
  const [failed, setFailed] = useState(false)
  const [sort, setSort] = useState<Sort>("fresh")

  const load = useCallback(() => {
    let live = true
    setFailed(false)
    fetch(`/${lang}/tg/api/level?at=${encodeURIComponent(at)}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((j: { ok?: boolean; numbers?: Numbers; rows?: TreeRow[] }) => {
        if (!live) return
        if (j.ok && j.numbers && j.rows) setData({ numbers: j.numbers, rows: j.rows })
        else setFailed(true)
      })
      .catch(() => { if (live) setFailed(true) })
    return () => { live = false }
  }, [lang, at])
  useEffect(() => load(), [load])
  useEffect(() => {
    const again = () => { setData(null); load() }
    window.addEventListener("tg-refresh", again)
    return () => window.removeEventListener("tg-refresh", again)
  }, [load])

  const rows = useMemo(() => (data ? sorted(data.rows, sort) : []), [data, sort])
  const chip = (r: TreeRow) => (r.state === "waiting" || r.state === "done" || r.state === "cancelled" ? ui.states[r.state] : null)

  return (
    <div className="flex flex-col gap-5" data-block="tg-level" data-tg-level={data ? "ready" : failed ? "failed" : "loading"}>
      <TgNumbers numbers={data?.numbers ?? null} ui={ui.numbers} />
      <Tabs onValueChange={(v) => setSort(v as Sort)} value={sort}>
        <TabsList aria-label={ui.sortLabel} className="grid h-9 w-full grid-cols-3">
          <TabsTrigger value="fresh">{ui.sorts.fresh}</TabsTrigger>
          <TabsTrigger value="active">{ui.sorts.active}</TabsTrigger>
          <TabsTrigger value="urgent">{ui.sorts.urgent}</TabsTrigger>
        </TabsList>
      </Tabs>
      {failed ? <Alert data-block="tg-level-failed"><AlertDescription>{ui.failed}</AlertDescription></Alert> : null}
      <ItemGroup className="overflow-hidden rounded-xl bg-[var(--tg-card)]" data-block="tg-level-list">
        {!data && !failed ? [0, 1, 2].map((i) => (
          <div className="flex min-h-14 flex-col justify-center gap-2 px-4 py-2.5" data-block="tg-level-skeleton" key={i}>
            <Skeleton className={cn("h-3.5", ["w-3/5", "w-1/2", "w-7/12"][i])} />
            <Skeleton className={cn("h-3", ["w-5/6", "w-2/3", "w-3/4"][i])} />
          </div>
        )) : null}
        {data && !rows.length ? <p className="px-4 py-3.5 text-[length:var(--fs-small)] text-muted-foreground leading-normal" data-block="tg-level-empty">{ui.empty}</p> : null}
        {rows.map((r, i) => r.kind === "folder" ? (
          <TgRowView divided={i > 0} href={`${base}/${r.id}`} key={r.id} title={r.title} />
        ) : (
          <TgRowView dim={r.state === "done" || r.state === "cancelled"} divided={i > 0} href={`${base}/${r.id}`} key={r.id} stamp={whenOf(r.when, lang, ui.yesterday)} title={r.title}>
            {chip(r) || r.line ? (
              <span className="flex min-w-0 items-center gap-1.5 text-[length:var(--fs-small)] text-muted-foreground" data-block="tg-level-line">
                {chip(r) ? <Badge variant="secondary">{chip(r)}</Badge> : null}
                {r.line ? <span className="min-w-0 truncate">{r.line}</span> : null}
              </span>
            ) : null}
          </TgRowView>
        ))}
        {data ? <TgAddNode at={at} dialogUi={dialogUi} divided={rows.length > 0} lang={lang} onAdded={() => { setData(null); load() }} place={place} ui={ui.add} /> : null}
      </ItemGroup>
    </div>
  )
}
