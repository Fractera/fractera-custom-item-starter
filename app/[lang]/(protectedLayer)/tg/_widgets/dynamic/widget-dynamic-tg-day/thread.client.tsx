"use client"
// @local — the thread of one day (core step 984, the cabin's half): the person's matters in order as a timetable — times on the left, the thread
// with the same numbered faces as on the map, the matter on the right; between two of them the road with «leave by». Where they do not make it the
// thread breaks in red and says how much is missing and why; a road whose spare minutes do not fit is orange. A stop opens down to its own two acts; «+2» on it (or on a road) — so many matters run
// at the same minutes, and they stand inside (beside.client; Roma, 2026-12-23, Telegram 3916). Bound to «Карта дня».

import { ArrowRight, House, Undo2 } from "lucide-react"
import type { ReactNode } from "react"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Badge } from "@/components/ui/badge"
import { TgMark } from "@/components/tg/tg-mark"
import { TILE } from "@/components/tg/tg-tone"
import { cn } from "@/lib/utils"
import { type Acting, MatterActs } from "./acts.client"
import { BesideTrack, type DayOpen } from "./beside.client"
import type { DayMatter } from "./matters"
import type { DayUi } from "./ui.i18n"

/** `moved` — it was to be today and stands on another day now: the thread keeps its place, quiet; `thin` — a road that fits, its spare minutes do not. */
export type StopState = "ahead" | "thin" | "late" | "done" | "moved"
/** `n` — its number, null — home (`open` — what they do there); `now` — its word: the person is here at this minute; `matter` — whose stop it is: it opens to its two acts. */
export type DayStop = { id: string; n: number | null; title: string; hint: string | null; /** by whose clock its hour lives (1036-5) */ mark?: string | null; time: string | null; state: StopState; now?: string | null; moved?: string | null; matter?: DayMatter; open?: DayOpen | null }
/** A road — or free minutes before it (`free`). */
export type DayTrip = { leave: string; title: string; hint?: string | null; state: StopState; now?: string | null; free?: boolean; open?: DayOpen | null }
export type ThreadRow = { stop: DayStop; free?: DayTrip | null; trip: DayTrip | null }

const FACE: Record<StopState, string> = { ahead: TILE.blue, thin: TILE.blue, late: TILE.red, done: TILE.gray, moved: TILE.gray }
const LINE: Record<StopState, string> = {
  ahead: "border-solid border-(--tg-tile-blue)", thin: "border-solid border-(--tg-tile-orange)", late: "border-dashed border-(--tg-tile-red)", done: "border-solid border-(--tg-tile-gray)", moved: "border-solid border-(--tg-tile-gray)",
}
/** The tiles' colours are too light for words: deepened toward the text they read in both themes (the same mix as the timeline tool). */
const RED = "text-[color-mix(in_oklab,var(--tg-tile-red)_72%,var(--foreground))]"
const BLUE = "text-[color-mix(in_oklab,var(--tg-tile-blue)_72%,var(--foreground))]"
const ORANGE = "text-[color-mix(in_oklab,var(--tg-tile-orange)_50%,var(--foreground))]"
const QUIET = "text-(--tg-quiet)" // the muted token is the text's own colour in this design: quiet is said by opacity
const COLUMNS = "grid grid-cols-[3rem_2rem_minmax(0,1fr)_1rem] gap-x-3 px-4"
/** The accordion's own trigger, laid on the thread's columns: its chevron is the last of them. */
const PRESS = "items-stretch rounded-none py-0 text-left font-normal hover:no-underline active:bg-muted [&>svg]:translate-y-0 [&>svg]:self-center"

/** A piece of the thread, exactly under the middle of the faces. */
const Line = ({ state, className }: { state: StopState; className?: string }) => (
  <span aria-hidden className={cn("absolute left-1/2 -translate-x-1/2 border-l-4", LINE[state], className)} data-block="tg-day-line" />
)
const Plus = ({ open }: { open?: DayOpen | null }) => open?.beside.length
  ? <Badge className={cn("self-center border-0 bg-(--tg-tile-blue)/12 px-2 text-[length:var(--fs-small)] font-semibold tabular-nums", BLUE)} data-block="tg-day-plus">+{open.beside.length}</Badge>
  : null

/** What stands under a pressed row: the thread goes on through it on the left. */
const Inside = ({ state, children }: { state: StopState; children: ReactNode }) => (
  <AccordionContent className="pb-0">
    <div className={COLUMNS} data-block="tg-day-inside">
      <span />
      <span className="relative self-stretch" data-block="tg-day-through"><Line className="inset-y-0" state={state} /></span>
      <div className="col-span-2 min-w-0" data-block="tg-day-inside-words">{children}</div>
    </div>
  </AccordionContent>
)

/** `act` — the word on the way into a matter's chat. */
function Trip({ trip, act, id }: { trip: DayTrip; act: string; id: string }) {
  const tight = trip.state === "late" ? RED : trip.state === "thin" ? ORANGE : null
  const height = tight ? "min-h-16" : "min-h-10"
  const body = (
    <>
      <span className={cn("self-center text-right text-[length:var(--fs-small)] tabular-nums", tight ? cn("font-semibold", tight) : trip.now ? cn("font-semibold", BLUE) : QUIET)}>{trip.leave}</span>
      <span className="relative self-stretch" data-block="tg-day-way"><Line className="inset-y-0" state={trip.state} /></span>
      <span className="flex min-w-0 items-center gap-2" data-block="tg-day-trip-line">
        <span className="flex min-w-0 flex-1 flex-col justify-center py-1" data-block="tg-day-trip-words">
          <span className={cn("text-[length:var(--fs-small)] leading-snug", tight ? cn("font-semibold", tight) : trip.free ? "font-medium" : QUIET)}>{trip.title}</span>
          {trip.hint ? <span className="text-[length:var(--fs-small)] leading-snug text-foreground">{trip.hint}</span> : null}
        </span>
        <Plus open={trip.open} />
      </span>
    </>
  )
  if (!trip.open) return <div className={cn(COLUMNS, height)} data-block="tg-day-trip" data-state={trip.state}>{body}</div>
  return (
    <AccordionItem data-block="uf87g" className="border-b-0" value={id}>
      <AccordionTrigger className={cn(COLUMNS, PRESS, height)}>{body}</AccordionTrigger>
      <Inside state={trip.state}><BesideTrack act={act} open={trip.open} /></Inside>
    </AccordionItem>
  )
}

function Stop({ stop, before, after, words, lang, ...acting }: Acting & { stop: DayStop; before: StopState | null; after: StopState | null; words: DayUi; lang: string }) {
  const quiet = stop.state === "done" || stop.state === "moved"
  const body = (
    <>
      <span className="flex flex-col justify-center text-right" data-block="tg-day-stop-time">
        <span className={cn("text-[length:var(--fs-body)] font-semibold leading-tight tabular-nums", stop.state === "late" && RED, quiet && QUIET, stop.state === "moved" && "line-through")}>{stop.time}</span>
        {stop.now ? <span className={cn("text-[length:var(--fs-eyebrow)] leading-none", BLUE)} data-block="tg-day-now">{stop.now}</span> : null}
      </span>
      <span className="relative flex items-center justify-center self-stretch" data-block="tg-day-face">
        {before ? <Line className="top-0 h-1/2" state={before} /> : null}
        {after ? <Line className="bottom-0 h-1/2" state={after} /> : null}
        <span className={cn("relative flex size-8 items-center justify-center rounded-full text-[length:var(--fs-small)] font-semibold text-(--tg-tile-fg) tabular-nums", stop.n === null ? TILE.green : FACE[stop.state], stop.now && "ring-4 ring-(--tg-tile-blue)/25")}>
          {stop.state === "moved" ? <Undo2 aria-hidden className="size-4" /> : stop.n ?? <House aria-hidden className="size-4" />}
        </span>
      </span>
      <span className="flex min-w-0 items-center gap-2" data-block="tg-day-stop-line">
        <span className={cn("flex min-w-0 flex-1 flex-col justify-center py-1.5", quiet && QUIET)} data-block="tg-day-stop-words">
          <span className="line-clamp-2 text-[length:var(--fs-body)] font-medium leading-snug" data-block="tg-day-stop-title">{stop.title}</span>
          {stop.hint ? <span className={cn("line-clamp-2 text-[length:var(--fs-small)] leading-snug", !quiet && QUIET)}>{stop.hint}</span> : null}
          <TgMark className={quiet ? QUIET : undefined} text={stop.mark} />
          {stop.moved ? <span className={cn("flex items-center gap-1 text-[length:var(--fs-small)] font-medium", BLUE)} data-block="tg-day-moved"><ArrowRight aria-hidden className="size-3.5" />{stop.moved}</span> : null}
        </span>
        <Plus open={stop.open} />
      </span>
    </>
  )
  if (!stop.matter && !stop.open) return <div className={cn(COLUMNS, "min-h-13 items-stretch")} data-block="tg-day-stop">{body}</div>
  return (
    <AccordionItem data-block="k0l0s" className="border-b-0" value={stop.id}>
      <AccordionTrigger className={cn(COLUMNS, PRESS, "min-h-13")}>{body}</AccordionTrigger>
      <Inside state={after ?? stop.state}>
        {stop.matter ? <div className="pt-1.5 pb-4" data-block="tg-day-stop-acts"><MatterActs {...acting} lang={lang} matter={stop.matter} tight words={words} /></div> : null}
        {stop.open ? <BesideTrack act={words.chat} open={stop.open} /> : null}
      </Inside>
    </AccordionItem>
  )
}

/** `tied` — the thread goes on from a stop to the next one with no road between them (one place, or the roads are not counted). */
export function DayThread({ rows, words, lang, ...acting }: Acting & { rows: ThreadRow[]; words: DayUi; lang: string }) {
  const tied = (i: number): StopState | null => (i >= 0 && i + 1 < rows.length ? rows[i].trip?.state ?? (rows[i].stop.state === "done" || rows[i].stop.state === "moved" ? "done" : "ahead") : null)
  return (
    <Accordion className="flex flex-col py-3" data-block="tg-day-thread" type="multiple">
      {rows.map(({ stop, free, trip }, i) => (
        <div className="flex scroll-mt-20 flex-col" data-block="tg-day-row" data-state={stop.state} id={`stop-${stop.id}`} key={stop.id}>
          <Stop {...acting} lang={lang} after={free?.state ?? tied(i)} before={tied(i - 1)} stop={stop} words={words} />
          {free ? <Trip act={words.chat} id={`${stop.id}-free`} trip={free} /> : null}
          {trip ? <Trip act={words.chat} id={`${stop.id}-trip`} trip={trip} /> : null}
        </div>
      ))}
    </Accordion>
  )
}
