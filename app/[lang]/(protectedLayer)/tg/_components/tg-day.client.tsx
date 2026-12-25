"use client"
// @local — the day a group of the Mini App speaks of (core step 984; Roma, 2026-12-23, Telegram 3935: «справа от этого текста должен стоять
// календарик … если он нажмёт следующий день то лучше показать слово завтра вместо даты»): the group's head — the day in words, one press
// back to today, the calendar with a dot under every day that holds something. The day chosen lives as long as the window is open and
// nowhere else, so a new opening starts from today («чтобы мы не пришлось каждый раз прыгать назад»). Bound to the /tg branch.

import dynamic from "next/dynamic"
import Link from "@/components/tg/tg-link.client"
import { useState } from "react"
import { CalendarDays, ChevronLeft, Undo2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Eyebrow, H2 } from "@/components/ui/typography"
import { dateOf, dayLine, dayWords, isoOf, weekStart } from "@/lib/day-words.mjs"
import { cn } from "@/lib/utils"
import type { TgDayUi } from "./tg-day.i18n"

// the month is a library of its own weight: it comes with the first press, never with the home
const Calendar = dynamic(() => import("@/components/ui/calendar").then((m) => m.Calendar), { ssr: false, loading: () => <div className="h-[21rem] w-[19.25rem]" data-block="tg-day-wait" /> })

export type TgDayWords = Pick<TgDayUi, "pick" | "back" | "legend" | "next" | "prev">

let chosen: string | null = null // the window's own memory: gone with the window
let read = false
/** A window opened at a day of its own — `?day=2026-12-25`, the button under the day's proposal (core step 1009) — begins there, once. */
function first(): string | null {
  if (!read && typeof window !== "undefined") {
    read = true
    const d = new URLSearchParams(window.location.search).get("day")
    if (d && /^\d{4}-\d{2}-\d{2}$/.test(d) && d !== isoOf(new Date())) chosen = d
  }
  return chosen
}

/** The day chosen in this window; today when nothing was chosen, and today again after midnight. */
export function useTgDay() {
  const today = isoOf(new Date())
  const [day, set] = useState<string | null>(first)
  const pick = (iso: string) => { chosen = iso === today ? null : iso; set(chosen) }
  return { today, day: day ?? today, pick }
}

type PickerProps = { lang: string; day: string; today: string; planned: string[]; words: TgDayWords; onPick: (iso: string) => void }

/** The calendar behind its button: `planned` — the days that hold something, `YYYY-MM-DD`. */
function DayPicker({ lang, day, planned, words, onPick }: PickerProps) {
  const [open, setOpen] = useState(false)
  const say = (d: Date, how: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(lang, how).format(d)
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
          formatters={{ formatCaption: (d) => { const s = say(d, { month: "long", year: "numeric" }); return s.charAt(0).toUpperCase() + s.slice(1) }, formatWeekdayName: (d) => say(d, { weekday: "short" }) }}
          labels={{ labelDayButton: (d) => say(d, { weekday: "long", day: "numeric", month: "long" }), labelGrid: (d) => say(d, { month: "long", year: "numeric" }), labelNext: () => words.next, labelPrevious: () => words.prev }}
          mode="single"
          modifiers={{ planned: planned.map(dateOf) }}
          modifiersClassNames={{ planned: "after:pointer-events-none after:absolute after:bottom-1.5 after:left-1/2 after:z-20 after:size-1 after:-translate-x-1/2 after:rounded-full after:bg-(--tg-tile-orange) data-[selected=true]:after:bg-primary-foreground" }}
          onSelect={(d?: Date) => { if (d) onPick(isoOf(d)); setOpen(false) }}
          selected={dateOf(day)}
          showOutsideDays={false}
          weekStartsOn={weekStart(lang) as 0 | 1 | 6}
        />
        <p className="flex items-center gap-2 px-2 pt-2 text-[length:var(--fs-small)] text-muted-foreground" data-block="tg-day-legend"><span aria-hidden className="size-1.5 shrink-0 rounded-full bg-(--tg-tile-orange)" />{words.legend}</p>
      </PopoverContent>
    </Popover>
  )
}

/** The day's own acts in any head: back to today when it is another day, the calendar. */
export function TgDayActs(p: PickerProps) {
  return (
    <>
      {p.day !== p.today ? <Button aria-label={p.words.back} className="size-11 rounded-full text-primary" onClick={() => p.onPick(p.today)} size="icon" variant="ghost"><Undo2 aria-hidden className="size-5" /></Button> : null}
      <DayPicker {...p} />
    </>
  )
}

/** The head of a group: `todayWord` — the group's own word for today, already in the person's language. */
export function TgDayHead({ todayWord, ...p }: PickerProps & { todayWord: string }) {
  const { lang, day, today, words, onPick } = p
  const away = day !== today
  return (
    <div className="flex h-7 items-center justify-between gap-2 px-4" data-block="tg-day-head">
      <Eyebrow aria-live="polite" className={cn("min-w-0 truncate tracking-wider", away ? "text-foreground" : "text-muted-foreground")} data-block="tg-day-name">{away ? dayWords(day, today, lang) : todayWord}</Eyebrow>
      <div className="-mr-3 flex shrink-0 items-center" data-block="tg-day-acts">
        {away ? (
          <Button className="h-11 gap-1.5 px-2 font-normal text-[length:var(--fs-small)] text-primary" onClick={() => onPick(today)} variant="ghost"><Undo2 aria-hidden className="size-4" />{words.back}</Button>
        ) : null}
        <DayPicker {...p} />
      </div>
    </div>
  )
}

/** The bar of a day's screen — «План», «Дела», «Карта дня» (the mocks agreed on 2026-12-18): the way back, the title over its day, the same
 *  calendar. One line high: the screen under it is the thing. */
export function TgDayBar({ title, back, ...p }: PickerProps & { title: string; back: { href: string; label: string } }) {
  const { lang, day, today } = p
  return (
    <div className="grid h-14 shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-2 px-3" data-block="tg-day-bar" data-tg-head="">
      <Link className="flex h-11 min-w-0 items-center gap-0.5 text-[length:var(--fs-body)] text-primary" href={back.href}><ChevronLeft aria-hidden className="-ml-1.5 size-5 shrink-0" /><span className="truncate">{back.label}</span></Link>
      <div className="flex min-w-0 flex-col items-center text-center" data-block="tg-day-title">
        {/* the screen's own title: level one for a reader, the working family and a line's height for the eye */}
        <H2 data-block="z62km" aria-level={1} className="max-w-full truncate text-[length:var(--fs-body)] leading-tight md:text-[length:var(--fs-body)]" variant="ui">{title}</H2>
        <span aria-live="polite" className="truncate text-[length:var(--fs-small)] text-(--tg-quiet) leading-tight">{dayLine(day, today, lang)}</span>
      </div>
      <div className="-mr-2 flex items-center justify-end" data-block="tg-day-bar-acts">
        <TgDayActs {...p} />
      </div>
    </div>
  )
}
