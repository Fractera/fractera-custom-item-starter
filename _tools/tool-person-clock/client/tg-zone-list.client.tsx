"use client"
// @local — the clocks of the world of the tool `tool-person-clock` (core step 1036-4, the screen 2 agreed in Telegram 5939): the clock of the thing in their hand stands apart on top, the rest scroll under it from west to east,
// each with its hour now. A row pressed says one wall; nothing is written by it. No search: he asked for a scroll. The hours turn with the minute they are told, so a second redraws nothing here.
import type { LucideIcon } from "lucide-react"
import { memo } from "react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import { hourOf } from "../types/face.mjs"
import type { Wall, World } from "../types/person-clock"

const ROW = "relative w-full justify-start gap-3 rounded-none border-0 px-4 text-left font-normal text-[length:var(--fs-body)] text-foreground hover:bg-muted active:bg-muted"
const LINE = "before:pointer-events-none before:absolute before:top-0 before:right-0 before:left-4 before:h-px before:bg-border"

/** One clock: what it is, a short word under it, its hour. */
function Row({ sign: Sign, title, word, hour, strong, className, onPress }: { sign?: LucideIcon; title: string; word?: string; hour: string; strong?: boolean; className?: string; onPress: () => void }) {
  return (
    <Button className={cn(ROW, word ? "h-[3.875rem]" : "h-12", className)} onClick={onPress} type="button" variant="ghost">
      {Sign ? <Sign aria-hidden className="size-[22px] text-primary" /> : null}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className={cn("truncate leading-tight", strong && "font-semibold")}>{title}</span>
        {word ? <span className="truncate text-[length:var(--fs-small)] leading-[1.125rem]">{word}</span> : null}
      </span>
      <span className="shrink-0 font-semibold tabular-nums">{hour}</span>
    </Button>
  )
}

/** `minute` — the server's moment, ms, by the minute; `sign` and `word` — the thing in their hand, drawn and named; `height` — of the part that scrolls. */
export const TgZoneList = memo(function TgZoneList({ world, minute, sign, word, mine, label, height, onPick }: {
  world: World | null; minute: number; sign: LucideIcon; word: string; mine: string; label: string; height: string; onPick: (wall: Wall) => void
}) {
  if (!world) {
    // as high as the list that comes: the screen has scrolled to its place already and nothing moves under the finger (✗ 29 Dec 2026: the card grew past the foot of the screen after the scroll)
    return (
      <div aria-busy className="flex flex-col gap-7 overflow-hidden px-4 py-5" data-block="tg-zones-wait" style={{ height: `calc(3.875rem + ${height})` }}>
        {[72, 48, 60, 40, 66, 52, 58].map((w) => <Skeleton className="h-5 shrink-0" data-block="tg-zones-wait-row" key={w} style={{ width: `${w}%` }} />)}
      </div>
    )
  }
  const own = world.here
  return (
    <div className="text-left" data-block="tg-zones">
      {own ? <Row className="border-border border-b bg-primary/12 hover:bg-primary/20 active:bg-primary/20" hour={hourOf(minute, own.off)} onPress={() => onPick(own)} sign={sign} strong title={own.city} word={word} /> : null}
      <ul aria-label={label} className="overflow-y-auto overscroll-contain" data-block="tg-zones-all" style={{ height }}>
        {world.rows.map((r, i) => (
          <li data-block="x1dsz" key={r.tz}><Row className={i > 0 ? LINE : undefined} hour={hourOf(minute, r.off)} onPress={() => onPick({ tz: r.tz, city: r.label, off: r.off })} title={r.label} word={r.mine ? mine : undefined} /></li>
        ))}
      </ul>
    </div>
  )
})
