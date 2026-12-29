"use client"
// @local — the face of the tool `tool-person-clock` (core step 1036-4, the screens 1, 1a, 3 and 4 agreed in Telegram 5939): what clock it is, the day, the hour with its seconds running, whose it is, one question and its keys. One
// sentence of alarm turns the edge orange. `TgClockLine` — the thin line that stands in its place for the day it was confirmed. It counts nothing and asks nobody: it is told what to show.
import type { ReactNode, Ref } from "react"
import { Check, ChevronRight, type LucideIcon } from "lucide-react"
import Link from "@/components/tg/tg-link.client"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export type Face = { day: string; time: string; seconds: string }
const KEY = "h-11 w-full rounded-[10px] border-0 font-semibold text-[length:var(--fs-body)]"

export function TgClock({ label, face, city, question, alarm, note, children, foot, below, ref }: {
  /** over the day: whose clock it is while it is not theirs yet */
  label?: string | null
  /** none — only the question is asked, the hours stand on its keys */
  face?: Face | null
  city?: string | null
  question: string
  alarm?: { sign: LucideIcon; text: string } | null
  /** under the keys: a press that did not go through */
  note?: string | null
  /** the keys, two in a row */
  children: ReactNode
  /** one quiet key under them, over the whole width */
  foot?: ReactNode
  /** under them, from edge to edge: the list of clocks */
  below?: ReactNode
  ref?: Ref<HTMLElement>
}) {
  const Sign = alarm?.sign
  return (
    <section className={cn("scroll-mt-3 overflow-hidden rounded-xl px-4 pt-3.5 pb-4 text-center text-foreground", alarm ? "border border-(--tg-tile-orange) bg-[color-mix(in_oklab,var(--tg-tile-orange)_13%,var(--tg-card))]" : "bg-(--tg-card)")} data-block="tg-clock" data-clock-alarm={alarm ? "" : undefined} ref={ref}>
      {alarm ? (
        <p className={cn("mb-2.5 flex items-start gap-2.5 text-left font-semibold text-[length:var(--fs-body)] leading-[1.375]", "border-b border-(--tg-tile-orange)/45 pb-3")} data-block="tg-clock-alarm">
          <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-(--tg-tile-orange) text-(--tg-tile-fg)">{Sign ? <Sign className="size-5" /> : null}</span>
          <span className="min-w-0 self-center text-pretty">{alarm.text}</span>
        </p>
      ) : null}
      {face ? (
        <>
          {label ? <p className="font-medium text-[length:var(--fs-small)] leading-5" data-block="tg-clock-label">{label}</p> : null}
          <p className={cn("font-medium text-[length:var(--fs-body)] leading-[1.375]", label && "mt-0.5")} data-block="tg-clock-day">{face.day}</p>
          {/* a reader asks for the hour when they want it: a clock that speaks every second is noise */}
          <p aria-live="off" className="font-bold text-[length:calc(3.5rem*var(--type-scale))] leading-[1.107] tracking-[-0.025em] tabular-nums" data-block="tg-clock-hour" role="timer">{face.time}<span className="font-normal">:{face.seconds}</span></p>
          {city ? <p className="text-balance font-semibold text-[length:var(--fs-lead)] leading-[1.334]" data-block="tg-clock-city">{city}</p> : null}
        </>
      ) : null}
      <p className={cn("text-balance font-semibold text-[length:var(--fs-body-md)] leading-[1.412]", face ? "mt-1.5" : "mt-0.5")} data-block="tg-clock-question">{question}</p>
      <div className="mt-3 grid grid-cols-2 gap-2.5" data-block="tg-clock-keys">{children}</div>
      {foot ? <div className="mt-1 -mb-1" data-block="tg-clock-foot">{foot}</div> : null}
      {note ? <p className="mt-2 text-[length:var(--fs-small)] leading-5" data-block="tg-clock-note" role="alert">{note}</p> : null}
      {below}
    </section>
  )
}

/** A key of the clock; `hour` — the second question's: the hour large, its city under it; `bare` — the quiet one of the foot, words alone. A press that takes long pales; the usual tenth of a second moves nothing. */
export function TgClockKey({ quiet, bare, busy, hour, children, className, ...rest }: { quiet?: boolean; bare?: boolean; busy?: boolean; hour?: string } & Omit<React.ComponentProps<typeof Button>, "variant" | "size">) {
  return (
    <Button aria-busy={busy || undefined} className={cn(KEY, bare && "font-medium text-primary hover:bg-transparent hover:text-primary active:opacity-60", hour && "h-15 flex-col gap-0 px-2 text-[length:calc(1.25rem*var(--type-scale))] leading-6 tabular-nums", "disabled:opacity-100 aria-busy:opacity-70 aria-busy:delay-300", className)} type="button" variant={bare ? "ghost" : quiet ? "secondary" : "default"} {...rest}>
      {hour ? <><span>{hour}</span><span className="max-w-full truncate font-medium text-[length:var(--fs-small)] leading-[1.125rem]">{children}</span></> : children}
    </Button>
  )
}

/** Their clock is kept: one thin line in place of the question, till the end of their day. */
export function TgClockLine({ href, text }: { href: string; text: string }) {
  return (
    <Link className="flex items-center gap-2.5 rounded-xl bg-(--tg-card) p-1.5 pr-3 font-medium text-[length:var(--fs-body)] text-foreground leading-snug active:bg-muted" data-tg-clock-line="" href={href}>
      <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-lg bg-(--tg-tile-green) text-(--tg-tile-fg)"><Check className="size-5" /></span>
      <span className="min-w-0 flex-1 text-pretty tabular-nums">{text}</span>
      <ChevronRight aria-hidden className="size-4 shrink-0" />
    </Link>
  )
}
