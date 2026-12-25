"use client"
// @local — «Можно проще» on «Карта дня» (core step 1009, line 4; Roma, 2026-12-23, Telegram 4084 to its still: «Хорошо пусть так»): what would make this day
// lighter — one trip for three, another thing beside a queue — in one glance: what is proposed, what it saves, its matters by the hour on the day's own thread.
// A blue dot moves, a grey one stays; no numbers here — the map numbers the day as it stands. «Принять» moves them all, «Не надо» ends it for good; what a
// press made stands in its place with the way back. The words come from the door (`lib/day/offer-words.mjs`). Bound to this widget.

import { Check, Hourglass, Layers2, ListOrdered, Route, Undo2 } from "lucide-react"
import { TgGroup } from "@/components/tg/tg-list.client"
import { TgRowView } from "@/components/tg/tg-row"
import { TILE } from "@/components/tg/tg-tone"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { useDayOffer } from "../../../_components/tg-day-data.client"
import type { DayUi } from "./ui.i18n"

const I = "size-[18px]"
const SIGN = { trip: Route, wait: Hourglass, beside: Layers2, row: ListOrdered }
const BIG = "h-12 rounded-xl text-[length:var(--fs-body)]"
/** The door's outcome begins with its own sign for the chat; here the tile is the sign. */
const bare = (line: string) => line.replace(/^\p{Extended_Pictographic}\uFE0F?\s*/u, "").replace(/[:.]$/, "")

export function DayOfferCard({ offer, done, busy, failed, act, ui }: ReturnType<typeof useDayOffer> & { ui: DayUi }) {
  const w = ui.offer
  const wrong = failed ? <p className="px-4 pb-3 text-[length:var(--fs-small)] text-destructive" data-block="tg-offer-failed" role="alert">{ui.notDone}</p> : null
  const [head, ...hours] = done?.line.split("\n") ?? []
  const Sign = offer ? SIGN[offer.sign] : Route
  return (
    <>
      {done ? (
        <TgGroup>
          <TgRowView marks={done.id ? <Button className="h-11 text-primary" disabled={busy} onClick={() => void act(done.id as string, "leave")} type="button" variant="ghost">{w.back}</Button> : null} media={done.id ? <Check aria-hidden className={I} /> : <Undo2 aria-hidden className={I} />} title={done.id ? w.done : bare(head)} tone={done.id ? "green" : "gray"}>
            {hours.map((h) => <span className="text-[length:var(--fs-small)] leading-snug tabular-nums" data-block="tg-offer-hour" key={h}>{h}</span>)}
          </TgRowView>
          {offer ? null : wrong}
        </TgGroup>
      ) : null}
      {offer ? (
        <TgGroup foot={offer.foot ? <p className="px-4 text-[length:var(--fs-small)] text-muted-foreground leading-normal" data-block="tg-offer-foot">{offer.foot}</p> : null} title={w.head}>
          <TgRowView clamp hint={offer.line} media={<Sign aria-hidden className={I} />} title={offer.title} tone="green" />
          <ol className="flex flex-col pb-1" data-block="tg-offer-rows">
            {offer.rows.map((r, i) => (
              <li className="grid min-h-13 grid-cols-[3rem_2rem_minmax(0,1fr)] gap-x-3 px-4" data-block="tg-offer-row" data-moved={r.moved || undefined} key={`${r.time}-${r.title}`}>
                <span className={cn("self-center text-right text-[length:var(--fs-body)] tabular-nums", r.moved ? "font-semibold" : "text-(--tg-quiet)")}>{r.time}</span>
                <span className="relative flex items-center justify-center self-stretch" data-block="tg-offer-face">
                  {i ? <span aria-hidden className="absolute top-0 left-1/2 h-1/2 -translate-x-1/2 border-(--tg-tile-blue) border-l-4" /> : null}
                  {i + 1 < offer.rows.length ? <span aria-hidden className="absolute bottom-0 left-1/2 h-1/2 -translate-x-1/2 border-(--tg-tile-blue) border-l-4" /> : null}
                  <span aria-hidden className={cn("relative rounded-full ring-4 ring-[var(--tg-card)]", r.moved ? cn("size-4.5", TILE.blue) : cn("size-3", TILE.gray))} />
                </span>
                <span className="flex min-w-0 flex-col justify-center py-1.5" data-block="tg-offer-words">
                  <span className={cn("line-clamp-2 text-[length:var(--fs-body)] leading-snug", r.moved && "font-medium")}>{r.title}</span>
                  {r.hint || r.was ? (
                    <span className="line-clamp-2 text-[length:var(--fs-small)] text-(--tg-quiet) leading-snug">
                      {r.hint}{r.was ? <>{r.hint ? ", " : ""}{w.was} <s>{r.was}</s></> : null}
                    </span>
                  ) : null}
                </span>
              </li>
            ))}
          </ol>
          {wrong}
          <div className="grid grid-cols-2 gap-2 px-4 pt-2 pb-4" data-block="tg-offer-acts">
            <Button className={BIG} disabled={busy} onClick={() => void act(offer.id, "accept")} type="button">{w.accept}</Button>
            <Button className={BIG} disabled={busy} onClick={() => void act(offer.id, "leave")} type="button" variant="secondary">{w.leave}</Button>
          </div>
        </TgGroup>
      ) : null}
    </>
  )
}
