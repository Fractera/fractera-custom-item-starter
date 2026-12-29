"use client"
// @local — the day a group of the Mini App speaks of (core step 984; Roma, 2026-12-23, Telegram 3935: «справа от этого текста должен стоять
// календарик … если он нажмёт следующий день то лучше показать слово завтра вместо даты»): the group's head — the day in words, one press
// back to today, the calendar with a dot under every day that holds something. The day chosen lives as long as the window is open and
// nowhere else, so a new opening starts from today («чтобы мы не пришлось каждый раз прыгать назад»). The calendar itself — `components/tg/tg-day-pick.client`. Bound to the /tg branch.

import Link from "@/components/tg/tg-link.client"
import { useState } from "react"
import { ChevronLeft, Undo2 } from "lucide-react"
import { TgDayActs, TgDayPicker, type TgDayPickProps } from "@/components/tg/tg-day-pick.client"
import { Button } from "@/components/ui/button"
import { Eyebrow, H2 } from "@/components/ui/typography"
import { useClock } from "@/lib/clock.client"
import { theClock } from "@/lib/clock-window.mjs"
import { dayLine, dayWords } from "@/lib/day-words.mjs"
import { cn } from "@/lib/utils"

let chosen: string | null = null // the window's own memory: gone with the window
let read = false
/** A window opened at a day of its own — `?day=2026-12-25`, the button under the day's proposal (core step 1009) — begins there, once. */
function first(): string | null {
  if (!read && typeof window !== "undefined") {
    read = true
    const d = new URLSearchParams(window.location.search).get("day")
    if (d && /^\d{4}-\d{2}-\d{2}$/.test(d) && d !== theClock().today()) chosen = d
  }
  return chosen
}

/** The day chosen in this window; today when nothing was chosen, and today again after midnight. Which day is today — by the clock of this element's person (`clock`), never by the phone's. */
export function useTgDay() {
  const clock = useClock(), today = clock.today()
  const [day, set] = useState<string | null>(first)
  const pick = (iso: string) => { chosen = iso === today ? null : iso; set(chosen) }
  return { today, day: day ?? today, pick, clock }
}

/** The head of a group: `todayWord` — the group's own word for today, already in the person's language. */
export function TgDayHead({ todayWord, ...p }: TgDayPickProps & { todayWord: string }) {
  const { lang, day, today, words, onPick } = p
  const away = day !== today
  return (
    <div className="flex h-7 items-center justify-between gap-2 px-4" data-block="tg-day-head">
      <Eyebrow aria-live="polite" className={cn("min-w-0 truncate tracking-wider", away ? "text-foreground" : "text-muted-foreground")} data-block="tg-day-name">{away ? dayWords(day, today, lang) : todayWord}</Eyebrow>
      <div className="-mr-3 flex shrink-0 items-center" data-block="tg-day-acts">
        {away ? (
          <Button className="h-11 gap-1.5 px-2 font-normal text-[length:var(--fs-small)] text-primary" onClick={() => onPick(today)} variant="ghost"><Undo2 aria-hidden className="size-4" />{words.back}</Button>
        ) : null}
        <TgDayPicker {...p} />
      </div>
    </div>
  )
}

/** The bar of a day's screen — «План», «Дела», «Карта дня» (the mocks agreed on 2026-12-18): the way back, the title over its day, the same
 *  calendar. One line high: the screen under it is the thing. */
export function TgDayBar({ title, back, ...p }: TgDayPickProps & { title: string; back: { href: string; label: string } }) {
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
