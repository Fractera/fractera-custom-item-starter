// A file of the tool thread-timeline: the next contact of an open matter, on top of its steps (node step 916; Roma, Telegram 3994: «третьей
// карточки … должна как бы по дизайну немножко отличаться иметь например большой текст по запланированным контакте … на какую дату и на
// какое время»; the mock approved in 4004). Its own look — a ring in the accent, the day and the hour large; its words are the step the
// person will be asked about. The time comes from whoever draws the tool (a calendar), never from the tool.

import { Clock } from "lucide-react"
import type { ReactNode } from "react"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import type { ThreadTimelineUi } from "../types/thread-timeline"
import { bigDayOf, soonOf } from "../types/when"

/** `late` — asked and no answer yet (`at` — when): the card turns to the alarm colour and says so; `again` — when it asks again. */
export type TimelineNextStep = { at: number; text: string | null; late?: boolean; again?: number | null }

export function TimelineNext({ next, lang, ui, action }: { next: TimelineNextStep; lang: string; ui: ThreadTimelineUi; action?: ReactNode }) {
  const { day, time } = bigDayOf(next.at, lang, ui.next)
  const accent = next.late ? "text-destructive" : "text-primary"
  return (
    <div className={cn("flex flex-col gap-2 rounded-xl bg-card px-4 py-3.5 ring-2", next.late ? "ring-destructive/70" : "ring-primary/70")} data-block="thread-timeline-next" data-status={next.late ? "late" : "planned"}>
      <div className="flex items-center justify-between gap-3" data-block="thread-timeline-next-head">
        <span className={cn("flex items-center gap-1.5 text-[length:var(--fs-eyebrow)] font-medium uppercase tracking-wider", accent)}>
          <Clock aria-hidden className="size-3.5" />{ui.next.label}
        </span>
        <Badge className={next.late ? "bg-destructive/15 text-destructive" : undefined} data-block="thread-timeline-next-status" variant="secondary">{next.late ? ui.next.late : ui.statuses.planned}</Badge>
      </div>
      <p className="flex flex-wrap items-baseline gap-x-2 font-semibold leading-tight" data-block="thread-timeline-next-when">
        <span className="text-[length:var(--fs-h2)]">{day}</span>
        <span className={cn("text-[length:var(--fs-h3)] tabular-nums", accent)}>{time}</span>
      </p>
      <p className="text-[length:var(--fs-body)] leading-snug text-muted-foreground" data-block="thread-timeline-next-words">{next.text?.trim() || ui.next.noWords}</p>
      {next.late && next.again ? <p className="text-[length:var(--fs-small)] text-muted-foreground" data-block="thread-timeline-next-again">{ui.next.again.replace("{when}", soonOf(next.again, lang))}</p> : null}
      {action}
    </div>
  )
}
