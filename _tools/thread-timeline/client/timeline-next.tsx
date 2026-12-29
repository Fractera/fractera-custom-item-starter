// A file of the tool thread-timeline: the next contact of an open matter, on top of its steps (node step 916; Roma, Telegram 3994: «третьей
// карточки … должна как бы по дизайну немножко отличаться иметь например большой текст по запланированным контакте … на какую дату и на
// какое время»; the mock approved in 4004, its look carried in 1.3.0 after 4056). Tinted in its tone and ringed — the accent while it waits,
// the alarm colour when it was asked and not answered; a dot and «Следующий контакт» with its state on the right; the day large and the hour
// in the tone; the words the person will be asked; the place's buttons in one row («Другое время», «Не напоминать» — what they do is the
// caller's). The time comes from whoever draws the tool (a calendar), never from the tool. 1.4.0 (node step 918; Roma, Telegram 4068: «когда
// будешь рядом с Лувром» in place of a date): the third face — a next contact BY PLACE: the place's name large, its circle in the tone and
// «по месту» on the right (short, so «Следующий контакт» keeps its whole width on a phone); the buttons keep their meaning (a time instead, or silence).

import type { ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { ThreadTimelineUi } from "../types/thread-timeline"
import { bigDayOf, soonOf, type TimelineClock } from "../types/when"
import { DOT, TONE, TONE_TEXT, TONE_TEXT_HOVER } from "./tone"

/** `late` — asked and no answer yet (`at` — when): the card turns to the alarm colour and says so; `again` — when it asks again.
 *  1.4.0: `place` — the next contact waits for a place, not a minute (`at` null): its name and its circle in words («10 км»). */
export type TimelineNextStep = { at: number | null; text: string | null; late?: boolean; again?: number | null; place?: { name: string; radius: string } | null }

/** 1.3.0: a button of the next contact's card — its words and what a press does (the caller's); `busy` — its press is under way. */
export type TimelineNextAction = { id: string; label: string; onPress: () => void; busy?: boolean }

export function TimelineNext({ next, lang, clock, ui, action, actions }: {
  next: TimelineNextStep; lang: string; clock: TimelineClock; ui: ThreadTimelineUi; action?: ReactNode; actions?: TimelineNextAction[]
}) {
  const place = next.place ?? null
  const { day, time } = place ? { day: place.name, time: place.radius } : next.at !== null ? bigDayOf(next.at, lang, ui.next, clock) : { day: "", time: "" }
  return (
    <div
      className={cn(TONE[next.late ? "late" : "active"], "flex flex-col gap-1.5 rounded-xl bg-[color-mix(in_oklab,var(--tone)_7%,var(--card))] px-4 py-3.5 ring-2 ring-(--tone)/80")}
      data-block="thread-timeline-next"
      data-status={next.late ? "late" : place ? "place" : "planned"}
    >
      <div className="flex items-center justify-between gap-3 text-[length:var(--fs-eyebrow)] uppercase tracking-wider text-muted-foreground" data-block="thread-timeline-next-head">
        <span className="flex min-w-0 items-center gap-2">
          <span aria-hidden className={DOT} />
          <span className="truncate">{ui.next.label}</span>
        </span>
        <span className={cn("shrink-0", next.late ? cn("font-semibold", TONE_TEXT) : null)} data-block="thread-timeline-next-status">{next.late ? ui.next.late : place ? ui.next.place : ui.statuses.planned}</span>
      </div>
      <p className="flex flex-wrap items-baseline gap-x-2 leading-tight" data-block="thread-timeline-next-when">
        <span className="text-[length:var(--fs-h2)] font-bold text-balance break-words">{day}</span>
        <span className={cn("text-[length:var(--fs-h3)] font-semibold tabular-nums", TONE_TEXT)}>{time}</span>
      </p>
      <p className="text-pretty text-[length:var(--fs-body)] leading-snug text-foreground/80" data-block="thread-timeline-next-words">{next.text?.trim() || ui.next.noWords}</p>
      {next.late && next.again ? <p className="text-[length:var(--fs-small)] text-muted-foreground" data-block="thread-timeline-next-again">{ui.next.again.replace("{when}", soonOf(next.again, lang, clock))}</p> : null}
      {actions?.length ? (
        <div className="mt-1.5 flex gap-2" data-block="thread-timeline-next-actions">
          {actions.map((a) => (
            <Button
              className={cn("h-10 flex-1 border-(--tone)/35 bg-card font-semibold hover:bg-(--tone)/10", TONE_TEXT, TONE_TEXT_HOVER)}
              data-next-action={a.id}
              disabled={a.busy}
              key={a.id}
              onClick={a.onPress}
              variant="secondary"
            >
              {a.label}
            </Button>
          ))}
        </div>
      ) : null}
      {action}
    </div>
  )
}
