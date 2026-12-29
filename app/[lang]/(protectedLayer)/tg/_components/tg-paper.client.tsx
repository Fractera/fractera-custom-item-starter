"use client"
// @local — the sheet of paper of an artifact that is counted, not kept (core step 1011-11; Roma, 2026-12-24, Telegram 4293: «то самое бумажную форму где все собирается и отмечается в деле»): its name, a quiet
// line, parts with rows that carry a tick. The day and a matter wear the same paper, because a day is a matter. Bound to the /tg branch.

import Link from "@/components/tg/tg-link.client"
import type { ReactNode } from "react"
import { Checkbox } from "@/components/ui/checkbox"
import { TgMark } from "@/components/tg/tg-mark"
import { H2, H3 } from "@/components/ui/typography"
import { cn } from "@/lib/utils"

export const PAPER_QUIET = "text-[length:var(--fs-small)] text-muted-foreground leading-snug tabular-nums"

export function TgPaper({ title, line, children }: { title: string; line: string | null; children: ReactNode }) {
  return (
    <article className="flex flex-col gap-4 rounded-xl bg-[var(--tg-card)] px-5 pt-5 pb-6" data-block="tg-paper">
      <div className="flex flex-col gap-1" data-block="tg-paper-head">
        <H2 className="text-[length:var(--fs-h2)] text-balance break-words first-letter:uppercase md:text-[length:var(--fs-h2)]" data-block="tg-paper-title">{title}</H2>
        {line ? <p className={PAPER_QUIET} data-block="tg-paper-line">{line}</p> : null}
      </div>
      {children}
    </article>
  )
}

export function TgPaperPart({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col" data-block="tg-paper-part">
      <H3 className="text-[length:var(--fs-body)] first-letter:uppercase md:text-[length:var(--fs-body)]" data-block="tg-paper-part-title" variant="ui">{title}</H3>
      <ul className="flex flex-col" data-block="tg-paper-list">{children}</ul>
    </section>
  )
}

/** `onTick` — the tick is touched: the form is asked for (core step 1011-15), nothing is closed by it; none: it cannot be moved here; `form` — that form, open under this row; `href` — where its name leads; `mark` — by whose clock its hour lives (1036-5). */
export function TgPaperRow({ title, hint, mark, href, done, crossed = done, busy, onTick, error, form }: { title: string; hint: string | null; mark?: string | null; href?: string; done: boolean; crossed?: boolean; busy?: boolean; onTick?: () => void; error?: string | null; form?: ReactNode }) {
  const words = (
    <>
      <span className={cn("text-[length:var(--fs-lead)] leading-7", crossed && "text-muted-foreground line-through decoration-1")}>{title}</span>
      {hint ? <span className={PAPER_QUIET}>{hint}</span> : null}
      <TgMark text={mark} />
      {error ? <span className="text-[length:var(--fs-small)] text-destructive" role="alert">{error}</span> : null}
    </>
  )
  return (
    <li className="flex flex-col gap-2 py-2" data-block="tg-paper-row">
      <div className="flex gap-3" data-block="tg-paper-line-of">
      <span className="flex h-7 items-center" data-block="tg-paper-tick">
        <Checkbox aria-label={title} checked={done} className="size-6 rounded-md data-checked:disabled:opacity-100 [&_svg]:size-4" disabled={busy || !onTick} onCheckedChange={onTick} />
      </span>
      {href ? <Link className="flex min-h-11 min-w-0 flex-1 flex-col" href={href}>{words}</Link> : <span className="flex min-h-11 min-w-0 flex-1 flex-col" data-block="tg-paper-words">{words}</span>}
      </div>
      {form}
    </li>
  )
}
