"use client"
// @local — «Дела»: what runs at the same time (core step 984; Roma, 2026-12-18, Telegram 2508–2548, the mock agreed; 2026-12-23, 3945: one
// cycle with «План» and «Карта дня»): every matter of the day is a row on the dial's own scale, and the rows run under the needle with it.
// What the needle crosses runs at this minute; a hatched row runs without the person (an agent, a washing machine). The one that needs them
// now is yellow, its card stands above it — three rows higher, so the two never merge (his 2.39 pm word). 1006-4: a closed one gives its yellow
// back and keeps its tick, a moved one is quiet and says where it stands now. Bound to the day's screens.

import { ArrowRight, Check, ChevronRight, Clock } from "lucide-react"
import Link from "@/components/tg/tg-link.client"
import { memo, type ReactNode, useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { TgMark } from "@/components/tg/tg-mark"
import type { TgTone } from "@/components/tg/tg-tone"
import { clockOf } from "@/lib/day-words.mjs"
import { nextAfter, ownAt, runsAt } from "@/lib/day/shown.mjs"
import { cn } from "@/lib/utils"
import type { DayTimeless } from "../../../_libs/day"
import { plural } from "../../../_libs/words"
import { MINUTE, rideDial } from "../../../_components/tg-dial.client"
import { type Acting, MatterActs, MatterPath } from "./acts.client"
import type { DayMatter } from "./matters"
import type { DayUi } from "./ui.i18n"

const ROW = 34
const GAP = 3 // rows between the card and the matter of this minute
const ABOVE = GAP + 3 // rows drawn above it: the ones seen, and those the card hides
/** Whole class strings, so Tailwind sees each one. */
const BAR: Record<TgTone, string> = {
  blue: "bg-(--tg-tile-blue)/25", orange: "bg-(--tg-tile-orange)/25", purple: "bg-(--tg-tile-purple)/25", green: "bg-(--tg-tile-green)/25", pink: "bg-(--tg-tile-pink)/25",
  teal: "bg-(--tg-tile-teal)/25", indigo: "bg-(--tg-tile-indigo)/25", red: "bg-(--tg-tile-red)/25", gray: "bg-(--tg-tile-gray)/25",
}
const HATCH = "[background-image:repeating-linear-gradient(-45deg,transparent_0_6px,rgb(0_0_0/0.1)_6px_12px)]"
const FOOT = "relative z-20 flex h-11 w-full shrink-0 items-center gap-2 rounded-none border-0 border-border border-t bg-[var(--tg-card)] px-4 font-normal text-[length:var(--fs-small)]"
const AT_RIGHT = "absolute inset-y-0 right-0 h-full gap-0.5 rounded-none px-2 font-normal text-[length:var(--fs-small)] tabular-nums"
/** The point of the needle on the row of this minute: a pseudo-element, so it comes and goes with a class (see `slot`). */
const POINT = "after:absolute after:top-1/2 after:left-1/2 after:z-10 after:size-3 after:-translate-x-1/2 after:-translate-y-1/2 after:rounded-full after:bg-foreground after:ring-2 after:ring-(color:--tg-now)"

/** Which matter the row number `s` shows when the first drawn one is `first`: a row that leaves at one end becomes the next one at the other. A node
 *  put in or taken out makes the browser recount the styles of the whole screen (`:root:has(…)` of the Mini App) — on a day of hundreds, where every
 *  step of the scale changes the matter, that was 11 ms a frame and 40 on a slow phone (measured 23 Dec 2026). */
const slot = (s: number, first: number, drawn: number) => first + ((((s - first) % drawn) + drawn) % drawn)

/** One matter's row. Drawn again only when something of its own changes: the tape under it rides the scale by itself, never by React. */
const Row = memo(function Row({ m, top, on, live, ahead, moved, onGo }: { m: DayMatter; top: number; on: boolean; live: boolean; ahead: boolean; moved: string; onGo: (m: number) => void }) {
  const { movedAt } = m
  return (
    <div className={cn("absolute inset-x-0 overflow-hidden", on ? `bg-(--tg-now) ${POINT}` : !live && "opacity-60")} data-block="tg-board-row" data-live={live || undefined} data-own={on || undefined} style={{ height: ROW, top }}>
      <div className="absolute inset-y-0 left-1/2 will-change-transform" data-block="tg-board-tape" ref={rideDial}>
        {m.leave !== undefined ? <span aria-hidden className="absolute top-1/2 border-foreground/40 border-t-2 border-dotted" style={{ left: m.leave * MINUTE, width: (m.from - m.leave) * MINUTE }} /> : null}
        {m.movedTo ? null : <span aria-hidden className={cn("absolute inset-y-2 rounded-full", on ? "bg-(--tg-tile-ink)/15" : BAR[m.tone], m.itself && HATCH)} style={{ left: m.from * MINUTE, width: Math.max((m.to - m.from) * MINUTE, 10) }} />}
      </div>
      <span className={cn("absolute top-1/2 left-2 flex max-w-[calc(50%-1.125rem)] -translate-y-1/2 items-center gap-1 rounded-full px-2 py-0.5 text-[length:var(--fs-small)]", on ? "bg-(--tg-tile-ink) font-semibold text-(--tg-now)" : "bg-[var(--tg-card)]/85 text-foreground", live && !on && "font-medium")}>
        {m.done ? <Check aria-hidden className="size-3.5 shrink-0" /> : null}
        <span className="truncate">{m.title}</span>
      </span>
      {m.movedTo ? (
        movedAt == null ? <span className="absolute top-1/2 right-3 -translate-y-1/2 text-[length:var(--fs-small)] tabular-nums">{m.movedTo}</span>
          : <Button aria-label={moved.replace("{t}", m.movedTo)} className={AT_RIGHT} onClick={() => onGo(movedAt)} variant="ghost"><ArrowRight aria-hidden className="size-3.5" />{m.movedTo}</Button>
      ) : <Button className={cn(AT_RIGHT, !ahead && "hidden")} onClick={() => onGo(m.from)} variant="ghost">{clockOf(m.from)}<ChevronRight aria-hidden className="size-4" /></Button>}
    </div>
  )
})

/** The card of the matter under the needle, or of the free hour. Drawn again when the matter changes, not with every minute that runs by. */
const NeedleCard = memo(function NeedleCard({ current, next, beside, onNow, words, lang, offer, ...acting }: Acting & { lang: string; current: DayMatter | null; next: DayMatter | null; beside: number; onNow: boolean; words: DayUi; offer: ReactNode }) {
  return (
    <div className={cn("relative z-20 m-3 mb-0 flex shrink-0 flex-col gap-3 rounded-2xl border-2 bg-[var(--tg-card)] p-4 shadow-lg", current && !current.done ? "border-(--tg-now)" : "border-border")} data-block="tg-board-card">
      <div className="flex items-baseline justify-between gap-3 text-[length:var(--fs-small)] text-(--tg-quiet)" data-block="tg-board-when">
        <span className="tabular-nums">{current ? `${clockOf(current.from)}–${clockOf(current.to)}${onNow ? ` · ${words.now}` : ""}` : next ? words.until.replace("{t}", clockOf(next.leave ?? next.from)) : ""}</span>
        {beside ? <span>{words.beside.replace("{n}", String(beside))}</span> : null}
      </div>
      <div className="flex flex-col gap-0.5" data-block="tg-board-what">
        <p data-block="cq3xr" className="line-clamp-2 font-semibold text-[length:var(--fs-h4)] leading-tight">{current ? current.title : words.free}</p>
        {current ? <><MatterPath path={current.path} place={current.place} />{current.movedTo ? null : <TgMark text={current.mark} />}</> : <p data-block="pbssi" className="truncate text-[length:var(--fs-small)] text-(--tg-quiet)">{next ? words.next.replace("{m}", next.title) : words.freeHint}</p>}
      </div>
      {current ? <MatterActs {...acting} lang={lang} matter={current} words={words} /> : offer}
    </div>
  )
})

/** `offer` — a day with nothing of the person's: the way to plan it; `onGo` — the dial runs to a minute; `timeless` — the matters of the day with no time yet: one is a way to its chat, several open their list. */
export function DayBoard({ day, at, now, words, lang, onGo, timeless, onTimeless, offer, ...acting }: Acting & {
  day: DayMatter[]; at: number; now: number | null; words: DayUi; lang: string; onGo: (m: number) => void; timeless: DayTimeless[]; onTimeless: () => void; offer: ReactNode
}) {
  const box = useRef<HTMLDivElement | null>(null)
  // `half` — minutes from the needle to an edge; `rows` — as many as this screen can show: a day of hundreds is drawn like a day of ten
  const [size, setSize] = useState({ half: 120, rows: 24 })
  useEffect(() => { if (box.current) setSize({ half: box.current.clientWidth / 2 / MINUTE, rows: Math.ceil(box.current.clientHeight / ROW) + 1 }) }, [])
  const current = ownAt(day, at)
  const hot = current && !current.done ? current : null
  const beside = day.filter((m) => m !== current && runsAt(m, at)).length
  const next = nextAfter(day, at)
  const i = Math.max(0, current ? day.indexOf(current) : next ? day.indexOf(next) : day.length - 1)
  const drawn = Math.min(day.length, size.rows + ABOVE)
  const first = Math.max(0, Math.min(i - ABOVE, day.length - drawn))
  const foot = <><Clock aria-hidden className="size-4 text-(--tg-quiet)" /><span className="min-w-0 flex-1 truncate text-left">{timeless.length === 1 ? words.timeless.replace("{m}", timeless[0].title) : plural(words.timelessMany, timeless.length, lang)}</span><ChevronRight aria-hidden className="size-4 text-(--tg-quiet)" /></>
  return (
    <div className="relative mx-3 mb-3 flex min-h-96 flex-1 flex-col overflow-hidden rounded-xl bg-[var(--tg-card)]" data-block="tg-board" ref={box}>
      <span aria-hidden className="pointer-events-none absolute inset-y-0 left-1/2 z-10 w-0.5 -translate-x-1/2 bg-foreground" />
      <NeedleCard {...acting} beside={beside} current={current} lang={lang} next={current ? null : next} offer={offer} onNow={at === now} words={words} />
      {/* the rows go under the card and never come out above it */}
      <div className="relative min-h-0 flex-1 [clip-path:inset(-4rem_0_0_0)]" data-block="tg-board-field">
        <div className="absolute inset-x-0 transition-transform duration-300 motion-reduce:transition-none" data-block="tg-board-rows" style={{ top: GAP * ROW + 6, transform: `translateY(${-i * ROW}px)` }}>
          {Array.from({ length: drawn }, (_, s) => {
            const k = slot(s, first, drawn)
            const m = day[k]
            return <Row ahead={m.from >= at + size.half - 12} key={s} live={runsAt(m, at) && !m.done} m={m} moved={words.moved} on={m === hot} onGo={onGo} top={k * ROW} />
          })}
        </div>
      </div>
      {timeless.length === 1 ? <Link className={FOOT} data-block="tg-board-timeless" href={timeless[0].chat}>{foot}</Link> : timeless.length ? <Button className={FOOT} data-block="tg-board-timeless" onClick={onTimeless} variant="ghost">{foot}</Button> : null}
    </div>
  )
}
