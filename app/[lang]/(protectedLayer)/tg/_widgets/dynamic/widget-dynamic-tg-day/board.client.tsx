"use client"
// @local — «Дела»: what runs at the same time (core step 984; Roma, 2026-12-18, Telegram 2508–2548, the mock agreed; 2026-12-23, 3945: one
// cycle with «План» and «Карта дня»): every matter of the day is a row on the dial's own scale, and the rows run under the needle with it.
// What the needle crosses runs at this minute; a hatched row runs without the person (an agent, a washing machine). The one that needs them
// now is yellow, its card stands above it — three rows higher, so the two never merge (his 2.39 pm word). Bound to the day's screens.

import { Check, ChevronRight, Clock, MessageCircle } from "lucide-react"
import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { Button, buttonVariants } from "@/components/ui/button"
import type { TgTone } from "@/components/tg/tg-tone"
import { clockOf } from "@/lib/day-words.mjs"
import { cn } from "@/lib/utils"
import { MINUTE } from "../../../_components/tg-dial.client"

/** A matter of a day, in its minutes. `leave` — when to set off for it; `itself` — it runs without the person. */
export type DayMatter = { id: string; title: string; path: string; from: number; to: number; leave?: number; itself?: boolean; done?: boolean; tone: TgTone; place?: string; text?: string; chat: string }
export type BoardWords = { timeless: string; now: string; until: string; beside: string; done: string; chat: string; free: string; freeHint: string; next: string }

const ROW = 34
const GAP = 3 // rows between the card and the matter of this minute
/** Whole class strings, so Tailwind sees each one. */
const BAR: Record<TgTone, string> = {
  blue: "bg-(--tg-tile-blue)/25", orange: "bg-(--tg-tile-orange)/25", purple: "bg-(--tg-tile-purple)/25", green: "bg-(--tg-tile-green)/25", pink: "bg-(--tg-tile-pink)/25",
  teal: "bg-(--tg-tile-teal)/25", indigo: "bg-(--tg-tile-indigo)/25", red: "bg-(--tg-tile-red)/25", gray: "bg-(--tg-tile-gray)/25",
}
const HATCH = "[background-image:repeating-linear-gradient(-45deg,transparent_0_6px,rgb(0_0_0/0.1)_6px_12px)]"

const runs = (m: DayMatter, at: number) => m.from <= at && at < m.to
/** The matter that needs the person at this minute: of several, the one that began first and is not a small thing beside it. */
export const ownAt = (day: DayMatter[], at: number) => day.filter((m) => !m.itself && runs(m, at)).sort((a, b) => b.to - b.from - (a.to - a.from))[0] ?? null

/** `onGo` — the dial runs to a minute; `timeless` — how many matters of the day have no time yet, `timelessHref` — where they wait. */
export function DayBoard({ day, at, now, words, onDone, onGo, timeless, timelessHref }: { day: DayMatter[]; at: number; now: number | null; words: BoardWords; onDone: (id: string) => void; onGo: (m: number) => void; timeless: number; timelessHref: string }) {
  const box = useRef<HTMLDivElement | null>(null)
  const [half, setHalf] = useState(120) // minutes from the needle to an edge
  useEffect(() => { if (box.current) setHalf(box.current.clientWidth / 2 / MINUTE) }, [])
  const current = ownAt(day, at)
  const beside = day.filter((m) => m !== current && runs(m, at)).length
  const next = day.find((m) => !m.itself && m.from > at) ?? null
  const i = current ? day.indexOf(current) : next ? day.indexOf(next) : day.length - 1
  return (
    <div className="relative mx-3 mb-3 flex min-h-96 flex-1 flex-col overflow-hidden rounded-xl bg-[var(--tg-card)]" data-block="tg-board" ref={box}>
      <span aria-hidden className="pointer-events-none absolute inset-y-0 left-1/2 z-10 w-0.5 -translate-x-1/2 bg-foreground" />
      <div className={cn("relative z-20 m-3 mb-0 flex shrink-0 flex-col gap-3 rounded-2xl border-2 bg-[var(--tg-card)] p-4 shadow-lg", current ? "border-(--tg-now)" : "border-border")} data-block="tg-board-card">
        <div className="flex items-baseline justify-between gap-3 text-[length:var(--fs-small)] text-foreground/65" data-block="tg-board-when">
          <span className="tabular-nums">{current ? `${clockOf(current.from)}–${clockOf(current.to)}${at === now ? ` · ${words.now}` : ""}` : next ? words.until.replace("{t}", clockOf(next.leave ?? next.from)) : ""}</span>
          {beside ? <span>{words.beside.replace("{n}", String(beside))}</span> : null}
        </div>
        <div className="flex flex-col gap-0.5" data-block="tg-board-what">
          <p className="font-semibold text-[length:var(--fs-h4)] leading-tight">{current ? current.title : words.free}</p>
          <p className="truncate text-[length:var(--fs-small)] text-foreground/65">{current ? [current.path, current.place].filter(Boolean).join(" · ") : next ? words.next.replace("{m}", next.title) : words.freeHint}</p>
        </div>
        {current ? (
          <div className="grid grid-cols-2 gap-2" data-block="tg-board-acts">
            <Button className="h-11" onClick={() => onDone(current.id)} variant="secondary"><Check aria-hidden className="size-4" />{words.done}</Button>
            <Link className={cn(buttonVariants(), "h-11")} href={current.chat}><MessageCircle aria-hidden className="size-4" />{words.chat}</Link>
          </div>
        ) : null}
      </div>
      <div className="relative min-h-0 flex-1" data-block="tg-board-field">
        <div className="absolute inset-x-0 transition-transform duration-300 motion-reduce:transition-none" data-block="tg-board-rows" style={{ top: GAP * ROW + 6, transform: `translateY(${-i * ROW}px)` }}>
          {day.map((m) => {
            const on = m === current
            const live = runs(m, at)
            const off = m.from >= at + half - 12 ? 1 : m.to <= at - half + 12 ? -1 : 0
            return (
              <div className={cn("relative overflow-hidden", on ? "bg-(--tg-now)" : !live && "opacity-60")} data-block="tg-board-row" data-live={live || undefined} data-own={on || undefined} key={m.id} style={{ height: ROW }}>
                <div className="absolute inset-y-0 left-1/2 will-change-transform" data-block="tg-board-tape" style={{ transform: "translateX(calc(-1 * var(--at, 0px)))" }}>
                  {m.leave !== undefined ? <span aria-hidden className="absolute top-1/2 border-foreground/40 border-t-2 border-dotted" style={{ left: m.leave * MINUTE, width: (m.from - m.leave) * MINUTE }} /> : null}
                  <span aria-hidden className={cn("absolute inset-y-2 rounded-full", on ? "bg-(--tg-tile-ink)/15" : BAR[m.tone], m.itself && HATCH)} style={{ left: m.from * MINUTE, width: Math.max((m.to - m.from) * MINUTE, 10) }} />
                </div>
                {on ? <span aria-hidden className="absolute top-1/2 left-1/2 z-10 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-foreground ring-2 ring-(color:--tg-now)" /> : null}
                <span className={cn("absolute top-1/2 left-2 flex max-w-[60%] -translate-y-1/2 items-center gap-1 rounded-full px-2 py-0.5 text-[length:var(--fs-small)]", on ? "bg-(--tg-tile-ink) font-semibold text-(--tg-now)" : "bg-[var(--tg-card)]/85 text-foreground", live && !on && "font-medium")}>
                  {m.done ? <Check aria-hidden className="size-3.5 shrink-0" /> : null}
                  <span className="truncate">{m.title}</span>
                </span>
                {off > 0 ? <Button className="absolute inset-y-0 right-0 h-full gap-0.5 rounded-none px-2 font-normal text-[length:var(--fs-small)] tabular-nums" onClick={() => onGo(m.from)} variant="ghost">{clockOf(m.from)}<ChevronRight aria-hidden className="size-4" /></Button> : null}
              </div>
            )
          })}
        </div>
      </div>
      {timeless ? (
        <Link className="relative z-20 flex h-11 shrink-0 items-center gap-2 border-border border-t bg-[var(--tg-card)] px-4 text-[length:var(--fs-small)]" data-block="tg-board-timeless" href={timelessHref}><Clock aria-hidden className="size-4 text-foreground/65" /><span className="flex-1">{words.timeless.replace("{n}", String(timeless))}</span><ChevronRight aria-hidden className="size-4 text-foreground/65" /></Link>
      ) : null}
    </div>
  )
}
