"use client"
// @local — the artifact of a day (core step 1011-11; Roma, 2026-12-24, Telegram 4293: «то самое бумажную форму где все собирается и отмечается в деле»): a sheet of paper with the day's steps — a tick closes a step
// by the day's own door, the name leads into the matter's chat. 🔒 Nothing of it is kept: it is drawn from the calendar at every reading, so it never tells an hour that has moved. Bound to this widget.

import Link from "next/link"
import type { ReactNode } from "react"
import { Checkbox } from "@/components/ui/checkbox"
import { EmptyState } from "@/components/ui/empty-state"
import { H2, H3 } from "@/components/ui/typography"
import { clockOf } from "@/lib/day-words.mjs"
import { cn } from "@/lib/utils"
import type { DayTimeless } from "../../../_libs/day"
import { fill } from "../../../_libs/words"
import { useActing } from "./acts.client"
import type { DayMatter } from "./matters"
import type { PlanUi } from "./plan.i18n"
import type { DayUi } from "./ui.i18n"

const QUIET = "text-[length:var(--fs-small)] text-muted-foreground leading-snug tabular-nums"

function Row({ title, href, hint, tick, crossed, error }: { title: string; href: string; hint: string | null; tick: ReactNode; crossed: boolean; error?: string | null }) {
  return (
    <li className="flex gap-3 py-2" data-block="tg-plan-sheet-row">
      <span className="flex h-7 items-center" data-block="tg-plan-sheet-tick">{tick}</span>
      <Link className="flex min-h-11 min-w-0 flex-1 flex-col" href={href}>
        <span className={cn("text-[length:var(--fs-lead)] leading-7", crossed && "text-muted-foreground line-through decoration-1")}>{title}</span>
        {hint ? <span className={QUIET}>{hint}</span> : null}
        {error ? <span className="text-[length:var(--fs-small)] text-destructive" role="alert">{error}</span> : null}
      </Link>
    </li>
  )
}

export function PlanSheet({ day, lang, matters, timeless, done, ui, words }: { day: string; lang: string; matters: DayMatter[]; timeless: DayTimeless[]; done: (entry: string) => Promise<boolean>; ui: PlanUi["sheet"]; words: DayUi }) {
  const { busy, failed, onDone } = useActing(done)
  const own = matters.filter((m) => !m.itself), all = own.length + timeless.length, closed = own.filter((m) => m.done).length + timeless.filter((m) => m.done).length
  const [y, mo, d] = day.split("-").map(Number), long = new Intl.DateTimeFormat(lang, { weekday: "long", day: "numeric", month: "long" }).format(new Date(y, mo - 1, d))
  const box = (label: string, on: boolean, press?: () => void) => <Checkbox aria-label={label} checked={on} className="size-6 rounded-md data-checked:disabled:opacity-100 [&_svg]:size-4" disabled={on || busy || !press} onCheckedChange={press} />
  return (
    <div className="flex flex-1 flex-col gap-3 px-3 pt-1 pb-10" data-block="tg-plan-sheet">
      <article className="flex flex-col gap-4 rounded-xl bg-[var(--tg-card)] px-5 pt-5 pb-6" data-block="tg-plan-sheet-paper">
        <header className="flex flex-col gap-1" data-block="tg-plan-sheet-head">
          <H2 className="text-[length:var(--fs-h2)] first-letter:uppercase md:text-[length:var(--fs-h2)]" data-block="ps1h2">{long}</H2>
          {all ? <p className={QUIET} data-block="ps2dn">{fill(ui.done, { n: closed, of: all })}</p> : null}
        </header>
        {own.length ? (
          <section className="flex flex-col" data-block="tg-plan-sheet-hours">
            <H3 className="text-[length:var(--fs-body)] md:text-[length:var(--fs-body)]" data-block="ps3h3" variant="ui">{ui.byHour}</H3>
            <ul className="flex flex-col" data-block="tg-plan-sheet-list">
              {own.map((m) => <Row crossed={Boolean(m.done || m.movedTo)} error={failed === m.id ? words.notDone : null} hint={[m.movedTo ? fill(words.moved, { t: m.movedTo }) : `${clockOf(m.from)}${m.assumed ? "" : `–${clockOf(m.to % 1440)}`}`, m.place].filter(Boolean).join(" · ")} href={m.chat} key={m.id} tick={box(m.title, Boolean(m.done), m.entry && !m.movedTo ? () => onDone(m) : undefined)} title={m.title} />)}
            </ul>
          </section>
        ) : null}
        {timeless.length ? (
          <section className="flex flex-col" data-block="tg-plan-sheet-free">
            <H3 className="text-[length:var(--fs-body)] md:text-[length:var(--fs-body)]" data-block="ps4h3" variant="ui">{ui.noTime}</H3>
            <ul className="flex flex-col" data-block="tg-plan-sheet-timeless">{timeless.map((m) => <Row crossed={m.done} hint={m.path} href={m.chat} key={m.id} tick={box(m.title, m.done)} title={m.title} />)}</ul>
          </section>
        ) : null}
        {all ? null : <EmptyState data-block="ps5em" hint={ui.free} title={ui.none} />}
      </article>
      {own.some((m) => m.entry && !m.done) ? <p className={cn(QUIET, "px-4")} data-block="ps6ft">{ui.foot}</p> : null}
    </div>
  )
}
