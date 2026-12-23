"use client"
// @local — the clock of a day over its scale, like a radio dial (core step 984; Roma, 2026-12-18, Telegram 2508–2538: the mocks of «План» and
// «Дела» agreed): the needle stands still, the day runs under it by a finger; ‹ › — the matter before and the next one, « » — the first and
// the last, a press on the clock — back to this minute. The scale is the phone's own scrolling, so it keeps its own inertia; what
// rides it (`rideDial`, the rows of «Дела») is moved with it by hand. Bound to the /tg branch.

import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, type LucideIcon } from "lucide-react"
import { memo, useCallback, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { clockOf } from "@/lib/day-words.mjs"
import { cn } from "@/lib/utils"

/** Pixels in a minute: an hour is 90, so a phone shows four of them. */
export const MINUTE = 1.5
export type DialWords = { first: string; prev: string; next: string; last: string; now: string; toNow: string; scale: string }
export type DialMark = { at: number; past: boolean }

// What rides the scale — the tapes of «Дела». Each is moved by itself: a variable on their common parent made the browser recount the styles of the
// whole screen at every step of the scale — 23 ms a frame on a day of hundreds, 70 on a slow phone (measured 23 Dec 2026).
const riders = new Set<HTMLElement>()
let place = 0
const move = (el: HTMLElement) => { el.style.transform = `translateX(${-place}px)` }
/** The ref of a thing that rides the scale: it stands where the scale stands, and goes with it. */
export function rideDial(el: HTMLElement | null) {
  if (!el) return
  riders.add(el)
  move(el)
  return () => { riders.delete(el) }
}

/** Ask the dial of this screen to run to a minute (a row of «Дела» that lies outside the view). */
export const dialTo = (m: number) => window.dispatchEvent(new CustomEvent("tg-dial", { detail: m }))

/** An arrow of the dial; `to` — the minute it runs to, none — nowhere to go. Drawn again only when it leads elsewhere. */
const Arrow = memo(function Arrow({ label, icon: Icon, to, big = false, onGo }: { label: string; icon: LucideIcon; to: number | undefined; big?: boolean; onGo: (m: number) => void }) {
  return (
    <Button aria-label={label} className={cn("shrink-0 rounded-full bg-[var(--tg-card)] shadow-none", big ? "size-11" : "size-10")} disabled={to === undefined} onClick={() => { if (to !== undefined) onGo(to) }} size="icon" variant="ghost"><Icon aria-hidden className="size-5" /></Button>
  )
})

/** The hours and the dots — drawn once for a day: the scale runs by the phone's own scrolling, and a minute of it redraws nothing here. */
const Scale = memo(function Scale({ marks }: { marks: DialMark[] }) {
  return (
    <div className="relative h-full" data-block="tg-dial-day" style={{ width: `calc(100% + ${24 * 60 * MINUTE}px)` }}>
      {Array.from({ length: 49 }, (_, i) => (
        <span className={cn("absolute bottom-0 w-px bg-foreground/45", i % 2 ? "h-1.5" : "h-3")} key={i} style={{ left: `calc(50cqw + ${i * 30 * MINUTE}px)` }} />
      ))}
      {Array.from({ length: 25 }, (_, h) => (
        <span className="absolute bottom-3.5 -translate-x-1/2 text-[length:var(--fs-small)] text-(--tg-quiet) tabular-nums leading-none" key={h} style={{ left: `calc(50cqw + ${h * 60 * MINUTE}px)` }}>{clockOf(h * 60 === 1440 ? 0 : h * 60)}</span>
      ))}
      {marks.map((m) => (
        <span aria-hidden className={cn("absolute top-1.5 size-2.5 -translate-x-1/2 rounded-full", m.past ? "bg-foreground/30" : "bg-(--tg-tile-orange)")} key={m.at} style={{ left: `calc(50cqw + ${m.at * MINUTE}px)` }} />
      ))}
    </div>
  )
})

export function TgDial({ value, onChange, marks, now, words }: { value: number; onChange: (m: number) => void; marks: DialMark[]; now: number | null; words: DialWords }) {
  const tape = useRef<HTMLDivElement | null>(null)
  const go = useCallback((m: number, smooth = true) => tape.current?.scrollTo({ left: m * MINUTE, behavior: smooth ? "smooth" : "instant" }), [])
  const run = useCallback((m: number) => go(m), [go])
  const start = useRef(value)
  useEffect(() => {
    go(start.current, false)
    const asked = (e: Event) => go((e as CustomEvent<number>).detail)
    window.addEventListener("tg-dial", asked)
    return () => window.removeEventListener("tg-dial", asked)
  }, [go])
  const at = marks.map((m) => m.at)
  const other = (m: number | undefined) => (m === value ? undefined : m)
  return (
    <div className="flex shrink-0 flex-col gap-2 px-3" data-block="tg-dial">
      <div className="flex items-center justify-between gap-1.5" data-block="tg-dial-clock">
        <Arrow big icon={ChevronsLeft} label={words.first} onGo={run} to={other(at[0])} />
        <Arrow icon={ChevronLeft} label={words.prev} onGo={run} to={at.findLast((m) => m < value)} />
        <Button className="h-14 flex-1 flex-col gap-0 px-0" onClick={() => now !== null && go(now)} variant="ghost">
          <span className="font-mono text-[2.5rem] tabular-nums leading-none tracking-tight">{clockOf(value)}</span>
          <span className="font-normal text-[length:var(--fs-eyebrow)] text-(--tg-quiet) leading-none">{now === null ? " " : value === now ? words.now : words.toNow}</span>
        </Button>
        <Arrow icon={ChevronRight} label={words.next} onGo={run} to={at.find((m) => m > value)} />
        <Arrow big icon={ChevronsRight} label={words.last} onGo={run} to={other(at.at(-1))} />
      </div>
      <div className="@container relative h-14 overflow-hidden rounded-xl bg-foreground/8 shadow-[inset_0_2px_6px_rgb(0_0_0/0.16)]" data-block="tg-dial-window">
        <div
          aria-label={words.scale}
          className="h-full overflow-x-scroll [mask-image:linear-gradient(90deg,transparent,#000_28px,#000_calc(100%-28px),transparent)] [scrollbar-width:none]"
          data-block="tg-dial-tape"
          onScroll={(e) => {
            const x = e.currentTarget.scrollLeft
            place = x
            riders.forEach(move)
            const m = Math.round(x / MINUTE)
            if (m !== value) onChange(m)
          }}
          ref={tape}
          role="group"
          tabIndex={0}
        >
          <Scale marks={marks} />
        </div>
        <span aria-hidden className="pointer-events-none absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-foreground before:absolute before:top-0 before:left-1/2 before:-translate-x-1/2 before:border-[5px] before:border-transparent before:border-t-foreground after:absolute after:bottom-0 after:left-1/2 after:-translate-x-1/2 after:border-[5px] after:border-transparent after:border-b-foreground" />
      </div>
    </div>
  )
}
