"use client"
// @local — the thread of one day (core step 984, the cabin's half): the person's matters in order as a timetable — times on the left, the thread
// with the same numbered faces as on the map, the matter on the right; between two of them the road with «leave by». Where they do not make it the
// thread breaks in red and says how much is missing and why. Bound to «Карта дня».

import { ChevronRight, House } from "lucide-react"
import Link from "next/link"
import { Badge } from "@/components/ui/badge"
import { Item } from "@/components/ui/item"
import { TILE } from "@/components/tg/tg-tone"
import { cn } from "@/lib/utils"

export type StopState = "ahead" | "late" | "done"
/** `now` — its word: the person is here at this minute. */
export type DayStop = { id: string; n: number | null; title: string; hint: string | null; time: string | null; state: StopState; now?: string | null; href?: string }
export type DayTrip = { leave: string; title: string; hint?: string | null; state: StopState }
export type ThreadRow = { stop: DayStop; trip: DayTrip | null }

const FACE: Record<StopState, string> = { ahead: TILE.blue, late: TILE.red, done: TILE.gray }
const LINE: Record<StopState, string> = {
  ahead: "border-solid border-(--tg-tile-blue)", late: "border-dashed border-(--tg-tile-red)", done: "border-solid border-(--tg-tile-gray)",
}
/** The red of the tiles is too light for words: deepened toward the text it reads in both themes (the same mix as the timeline tool). */
const RED = "text-[color-mix(in_oklab,var(--tg-tile-red)_72%,var(--foreground))]"
const QUIET = "text-foreground/65" // the muted token is the text's own colour in this design: quiet is said by opacity
const COLUMNS = "grid grid-cols-[3rem_2rem_minmax(0,1fr)_auto] gap-x-3 px-4"

/** A piece of the thread, exactly under the middle of the faces. */
const Line = ({ state, className }: { state: StopState; className?: string }) => (
  <span aria-hidden className={cn("absolute left-1/2 -translate-x-1/2 border-l-4", LINE[state], className)} data-block="tg-day-line" />
)

export function DayThread({ rows }: { rows: ThreadRow[] }) {
  return (
    <ol className="flex flex-col py-3" data-block="tg-day-thread">
      {rows.map(({ stop, trip }, i) => {
        const before = i ? rows[i - 1].trip?.state ?? null : null
        const body = (
          <>
            <span className={cn("self-center text-right text-[length:var(--fs-body)] font-semibold tabular-nums", stop.state === "late" && RED, stop.state === "done" && QUIET)}>{stop.time}</span>
            <span className="relative flex items-center justify-center self-stretch" data-block="tg-day-face">
              {before ? <Line className="top-0 h-1/2" state={before} /> : null}
              {trip ? <Line className="bottom-0 h-1/2" state={trip.state} /> : null}
              <span className={cn("relative flex size-8 items-center justify-center rounded-full text-[length:var(--fs-small)] font-semibold text-(--tg-tile-fg) tabular-nums", stop.n === null ? TILE.green : FACE[stop.state], stop.now && "ring-4 ring-(--tg-tile-blue)/25")}>
                {stop.n ?? <House aria-hidden className="size-4" />}
              </span>
            </span>
            <span className={cn("flex min-w-0 flex-col justify-center py-1.5", stop.state === "done" && QUIET)} data-block="tg-day-stop-words">
              <span className="flex min-w-0 items-center gap-2" data-block="tg-day-stop-title">
                <span className="truncate text-[length:var(--fs-body)] font-medium leading-snug">{stop.title}</span>
                {stop.now ? <Badge data-block="tg-day-now" variant="secondary">{stop.now}</Badge> : null}
              </span>
              {stop.hint ? <span className={cn("truncate text-[length:var(--fs-small)]", QUIET)}>{stop.hint}</span> : null}
            </span>
            {stop.href ? <ChevronRight aria-hidden className="size-4 self-center text-muted-foreground opacity-60" /> : <span />}
          </>
        )
        const row = cn(COLUMNS, "min-h-13 items-stretch rounded-none border-0 py-0")
        return (
          <li className="flex flex-col" data-block="tg-day-row" key={stop.id}>
            {stop.href ? <Item asChild className={cn(row, "active:bg-muted")} size="sm"><Link href={stop.href}>{body}</Link></Item> : <div className={row} data-block="tg-day-stop">{body}</div>}
            {trip ? (
              <div className={cn(COLUMNS, trip.state === "late" ? "min-h-16" : "min-h-10")} data-block="tg-day-trip" data-state={trip.state}>
                <span className={cn("self-center text-right text-[length:var(--fs-small)] tabular-nums", trip.state === "late" ? cn("font-semibold", RED) : QUIET)}>{trip.leave}</span>
                <span className="relative self-stretch" data-block="tg-day-way"><Line className="inset-y-0" state={trip.state} /></span>
                <span className="col-span-2 flex min-w-0 flex-col justify-center py-1" data-block="tg-day-trip-words">
                  <span className={cn("text-[length:var(--fs-small)] leading-snug", trip.state === "late" ? cn("font-semibold", RED) : QUIET)}>{trip.title}</span>
                  {trip.hint ? <span className="text-[length:var(--fs-small)] leading-snug text-foreground">{trip.hint}</span> : null}
                </span>
              </div>
            ) : null}
          </li>
        )
      })}
    </ol>
  )
}
