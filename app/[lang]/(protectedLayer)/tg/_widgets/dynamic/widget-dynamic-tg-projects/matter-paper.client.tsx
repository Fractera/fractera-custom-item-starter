"use client"
// @local — the artifact of a matter (core step 1011-11; Roma, 2026-12-24, Telegram 4293: «то самое бумажную форму где все собирается и отмечается в деле»): a sheet of paper with its events by their days, a tick
// closes one, whom they call, then the artifacts the matter holds and its records. 🔒 The sheet is counted at every opening from the calendar, never a kept copy. Bound to this widget.

import type { ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import { Skeleton } from "@/components/ui/skeleton"
import { PAPER_QUIET, TgPaper, TgPaperPart, TgPaperRow } from "../../../_components/tg-paper.client"
import { fill } from "../../../_libs/words"
import type { MatterEvent, useMatterPaper } from "./matter-door.client"
import type { TreeUi } from "./ui.i18n"

/** «пятница, 25 декабря» */
export function dayLong(day: string, lang: string): string {
  const [y, m, d] = day.split("-").map(Number)
  return new Intl.DateTimeFormat(lang, { weekday: "long", day: "numeric", month: "long" }).format(new Date(y, m - 1, d))
}
export const hoursOf = (e: MatterEvent) => (e.time ? `${e.time}${e.until ? `–${e.until}` : ""}` : null)
const hint = (e: MatterEvent) => [hoursOf(e), e.place && [e.place.name, e.place.address?.split(", ")[0]].filter(Boolean).join(", ")].filter(Boolean).join(" · ") || null

export function MatterPaperSide({ data, title, where, lang, ui, children }: { data: ReturnType<typeof useMatterPaper>; title: string; where: string; lang: string; ui: TreeUi["chat"]["sides"]; children: ReactNode }) {
  const { paper, failed, busy, undone, read, tick } = data
  const open = paper ? !["done", "cancelled"].includes(paper.state) : false
  const days = [...new Set((paper?.events ?? []).map((e) => e.day))]
  const line = paper ? [paper.draft ? ui.draft : null, paper.events.length ? fill(ui.count, { n: paper.events.filter((e) => e.done).length, of: paper.events.length }) : null, where].filter(Boolean).join(" · ") : where
  return (
    <div className="flex flex-1 flex-col gap-5 pb-10" data-block="tg-matter-paper" data-tg-paper={paper ? "ready" : failed ? "failed" : "wait"}>
      <TgPaper line={line} title={title}>
        {paper ? days.map((day) => (
          <TgPaperPart key={day ?? "none"} title={day ? dayLong(day, lang) : ui.noDay}>
            {paper.events.filter((e) => e.day === day).map((e) => <TgPaperRow busy={busy} done={e.done} error={undone === e.id ? ui.notDone : null} hint={hint(e)} key={e.id} onTick={open ? () => void tick(e.id, e.done) : undefined} title={e.title} />)}
          </TgPaperPart>
        )) : failed ? <div className="flex flex-col items-start gap-3" data-block="tg-matter-paper-failed" role="alert"><p data-block="mp1fl">{ui.failed}</p><Button className="h-11" onClick={() => void read()} variant="secondary">{ui.again}</Button></div>
          : <div aria-busy="true" className="flex flex-col gap-3" data-block="tg-matter-paper-wait"><Skeleton className="h-7 w-3/5" /><Skeleton className="h-7 w-4/5" /></div>}
        {paper?.people.length ? <section className="flex flex-col gap-1" data-block="tg-matter-paper-people"><p className={PAPER_QUIET} data-block="mp2pl">{ui.people}</p><p className="text-[length:var(--fs-lead)] leading-7" data-block="mp3pn">{paper.people.join(", ")}</p></section> : null}
        {paper && !paper.events.length ? <EmptyState data-block="mp4em" hint={ui.emptyHint} title={ui.empty} /> : null}
      </TgPaper>
      {children}
    </div>
  )
}
