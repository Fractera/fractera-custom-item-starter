"use client"
// @local — the journal of the person's Chrome (core step 1012-2): when, which site, what, allowed or refused. Kept by «Браузер», read by twenty lines.
import { useCallback, useEffect, useState } from "react"
import { TgNote } from "@/components/tg/tg-group"
import { Button } from "@/components/ui/button"
import { ItemGroup } from "@/components/ui/item"
import { Skeleton } from "@/components/ui/skeleton"
import { TgRowView } from "@/components/tg/tg-row"
import { doorOf } from "@/lib/browser/door.client"
import { useClock } from "@/lib/clock.client"
import type { BrowserWords } from "../../../_libs/words.i18n"

type Line = { n: number; at: number; who: string; site: string; action: string; allow: boolean }
const PAGE = 20

export function Journal({ lang, words: w }: { lang: string; words: BrowserWords }) {
  const clock = useClock(), [lines, setLines] = useState<Line[] | null>(null)
  const [end, setEnd] = useState(false)
  const [failed, setFailed] = useState(false)
  const read = useCallback(async (before: number | null) => {
    setFailed(false)
    try {
      const b = (await (await fetch(`${doorOf(lang)}?journal=${PAGE}${before === null ? "" : `&before=${before}`}`, { cache: "no-store" })).json()) as { ok?: boolean; lines?: Line[] }
      if (!b.ok || !b.lines) throw new Error("silent")
      const got = b.lines
      setLines((had) => (before === null ? got : [...(had ?? []), ...got.filter((x) => !had?.some((y) => y.n === x.n))]))
      setEnd(got.length < PAGE)
    } catch { setFailed(true) }
  }, [lang])
  useEffect(() => { void read(null) }, [read])
  return (
    <div className="flex flex-col gap-3 px-3 pt-3.5" data-block="browser-journal-list">
      {failed ? <TgNote>{w.silent}</TgNote> : !lines ? <Skeleton className="h-40 rounded-xl" /> : lines.length ? (
        <ItemGroup className="overflow-hidden rounded-xl bg-[var(--tg-card)]" data-block="browser-journal-card">
          {lines.map((l, i) => (
            <TgRowView aside={l.allow ? w.allowed : w.refused} divided={i > 0} hint={`${w.did[l.action] ?? l.action} · ${clock.say(l.at < 1e12 ? l.at * 1000 : l.at, lang, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}`} key={l.n} title={l.site || w.you} />
          ))}
        </ItemGroup>
      ) : <TgNote>{w.journalNone}</TgNote>}
      {lines?.length && !end ? <Button className="h-11" onClick={() => void read(lines[lines.length - 1].n)} variant="secondary">{w.more}</Button> : null}
    </div>
  )
}
