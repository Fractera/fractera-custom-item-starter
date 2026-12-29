"use client"
// @part tg-day-pick — the calendar behind a button in a head of the Mini App, and the press back to today (core step 984; Roma, 2026-12-23, Telegram 3935: «справа от этого текста должен стоять календарик»): a dot under every
// day that holds something (`planned`), days that cannot be chosen (`from`, `till`). The plan, the deeds and the map of a day use it, and so does the mail of a day (1015).

import dynamic from "next/dynamic"
import { CalendarDays, Undo2 } from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { sayDay } from "@/lib/clock-wall.mjs"
import { dateOf, isoOf, weekStart } from "@/lib/day-words.mjs"

// the month is a library of its own weight: it comes with the first press, never with the home
const Calendar = dynamic(() => import("@/components/ui/calendar").then((m) => m.Calendar), { ssr: false, loading: () => <div className="h-[21rem] w-[19.25rem]" data-block="tg-day-wait" /> })

export type TgDayWords = { pick: string; back: string; legend: string; next: string; prev: string }

/** `from`, `till` — the first and the last day that may be chosen; not given — any. */
export type TgDayPickProps = { lang: string; day: string; today: string; planned: string[]; words: TgDayWords; onPick: (iso: string) => void; from?: string | null; till?: string | null }

/** The calendar behind its button: `planned` — the days that hold something, `YYYY-MM-DD`. */
export function TgDayPicker({ lang, day, today, planned, words, onPick, from, till }: TgDayPickProps) {
  const [open, setOpen] = useState(false)
  // the calendar hands over a day as its own `Date`: only its name is taken, the same on every wall
  const say = (d: Date, how: Intl.DateTimeFormatOptions) => sayDay(isoOf(d), lang, how)
  return (
    <Popover onOpenChange={setOpen} open={open}>
      <PopoverTrigger asChild>
        <Button aria-label={words.pick} className="size-11 rounded-full text-primary" size="icon" variant="ghost"><CalendarDays aria-hidden className="size-5" /></Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-auto rounded-2xl p-3" collisionPadding={12} sideOffset={0}>
        <Calendar
          className="p-0 [--cell-size:min(--spacing(11),calc((100vw-4rem)/7))]"
          classNames={{ today: "font-semibold text-primary", caption_label: "select-none font-semibold text-[length:var(--fs-body)]", week: "mt-0.5 flex w-full" }}
          defaultMonth={dateOf(day)}
          disabled={from || till ? [...(from ? [{ before: dateOf(from) }] : []), ...(till ? [{ after: dateOf(till) }] : [])] : undefined}
          formatters={{ formatCaption: (d) => { const s = say(d, { month: "long", year: "numeric" }); return s.charAt(0).toUpperCase() + s.slice(1) }, formatWeekdayName: (d) => say(d, { weekday: "short" }) }}
          labels={{ labelDayButton: (d) => say(d, { weekday: "long", day: "numeric", month: "long" }), labelGrid: (d) => say(d, { month: "long", year: "numeric" }), labelNext: () => words.next, labelPrevious: () => words.prev }}
          mode="single"
          modifiers={{ planned: planned.map(dateOf) }}
          modifiersClassNames={{ planned: "after:pointer-events-none after:absolute after:bottom-1.5 after:left-1/2 after:z-20 after:size-1 after:-translate-x-1/2 after:rounded-full after:bg-(--tg-tile-orange) data-[selected=true]:after:bg-primary-foreground" }}
          onSelect={(d?: Date) => { if (d) onPick(isoOf(d)); setOpen(false) }}
          selected={dateOf(day)}
          showOutsideDays={false}
          today={dateOf(today)}
          weekStartsOn={weekStart(lang) as 0 | 1 | 6}
        />
        {planned.length || !(from || till) ? <p className="flex items-center gap-2 px-2 pt-2 text-[length:var(--fs-small)] text-muted-foreground" data-block="tg-day-legend"><span aria-hidden className="size-1.5 shrink-0 rounded-full bg-(--tg-tile-orange)" />{words.legend}</p> : null}
      </PopoverContent>
    </Popover>
  )
}

/** The day's own acts in any head: back to today when it is another day, the calendar. */
export function TgDayActs(p: TgDayPickProps) {
  return (
    <>
      {p.day !== p.today ? <Button aria-label={p.words.back} className="size-11 rounded-full text-primary" onClick={() => p.onPick(p.today)} size="icon" variant="ghost"><Undo2 aria-hidden className="size-5" /></Button> : null}
      <TgDayPicker {...p} />
    </>
  )
}
