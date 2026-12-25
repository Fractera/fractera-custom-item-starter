"use client"
// @local — what was closed before its minute, on «Карта дня» (core step 1011-15): nobody goes there any more, so it leaves the order of the day — and a finger that slipped would find nothing to press. It stands
// under the map with its hour, and its key opens the same form that brings it back. Bound to this widget.

import { TgGroup } from "@/components/tg/tg-list.client"
import { clockOf } from "@/lib/day-words.mjs"
import { type Acting, MatterActs } from "./acts.client"
import type { DayMatter } from "./matters"
import type { DayUi } from "./ui.i18n"

/** `now` — the minute of the day's screen: −1 for a day ahead, 1441 for one behind. */
export function ClosedAhead({ matters, now, lang, words, ...acting }: Acting & { matters: DayMatter[]; now: number; lang: string; words: DayUi }) {
  const list = matters.filter((m) => m.done && m.entry && !m.itself && m.point && m.from > now)
  if (!list.length) return null
  return (
    <TgGroup title={words.form.done}>
      {list.map((m) => (
        <div className="flex flex-col gap-3 border-border px-4 py-3 not-first:border-t" data-block="tg-map-closed" key={m.id}>
          <div className="flex flex-col" data-block="tg-map-closed-words">
            <p className="line-clamp-2 text-[length:var(--fs-body)] font-medium leading-snug" data-block="mc1ti">{m.title}</p>
            <p className="line-clamp-2 text-[length:var(--fs-small)] text-(--tg-quiet) leading-snug tabular-nums" data-block="mc2hi">{[clockOf(m.from), m.place].filter(Boolean).join(" · ")}</p>
          </div>
          <MatterActs {...acting} lang={lang} matter={m} words={words} />
        </div>
      ))}
    </TgGroup>
  )
}
