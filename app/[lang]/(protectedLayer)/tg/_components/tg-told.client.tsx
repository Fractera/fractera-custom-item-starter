"use client"
// @local — «Ты рассказывал» in the place finder (core step 1010; Roma, 2026-12-22, Telegram 3851: «вообще это на Тенерифе эйфелева башню нету … зато однажды
// ты рассказывал»): the person's own words that hold what they are looking for, the day they were said and the place they name. A press takes that
// place; a story that names none leads to the matter it was told in. The rows come with the map's answer (`tg/api/places`). Bound to the finder.

import { Check, MapPin, MessageCircle } from "lucide-react"
import { TgGroup } from "@/components/tg/tg-list.client"
import { TgRowView } from "@/components/tg/tg-row"
import { sayDay } from "@/lib/clock-wall.mjs"
import { theClock } from "@/lib/clock-window.mjs"
import { daysFrom, dayWords } from "@/lib/day-words.mjs"
import type { Told, ToldPlace } from "@/lib/maps/told.mjs"
import { far } from "@/lib/projects/geo.mjs"

/** «вчера», else the date; an old one says its year. */
function dayOf(at: number, lang: string) {
  const clock = theClock(), day = clock.dayAt(at), today = clock.today()
  if (daysFrom(today, day) >= -1) return dayWords(day, today, lang)
  return sayDay(day, lang, { day: "numeric", month: "long", ...(day.slice(0, 4) === today.slice(0, 4) ? {} : { year: "numeric" }) })
}

/** `line` — the map has no such place: said right above their words, as a person would; without it the group stands under its own head. */
export function TgTold({ told, title, line, chosenLabel, chosen, onPick, lang }: { told: Told[]; title: string; line: string | null; chosenLabel: string; chosen: (p: ToldPlace) => boolean; onPick: (p: ToldPlace) => void; lang: string }) {
  return (
    <TgGroup head={line ? <p className="px-4 text-[length:var(--fs-body)] leading-snug" data-block="tg-told-line">{line}</p> : undefined} title={title}>
      {told.map((t, i) => {
        const p = t.place, on = p ? chosen(p) : false
        return (
          <TgRowView divided={i > 0} hint={[dayOf(t.at, lang), t.title].filter(Boolean).join(", ")} href={p ? null : t.href} key={t.id} marks={on ? <Check aria-label={chosenLabel} className="size-5 text-primary" /> : null} media={<MessageCircle aria-hidden className="size-[18px]" />} onPress={p ? () => onPick(p) : undefined} pressed={p ? on : undefined} title={`«${t.quote}»`} tone="purple">
            {p ? (
              <span className="flex min-w-0 items-center gap-1 pt-0.5 text-[length:var(--fs-small)] text-primary" data-block="tg-told-place">
                <MapPin aria-hidden className="size-4 shrink-0" />
                <span className="truncate" data-block="tg-told-place-name">{p.name}</span>
                {p.away === null ? null : <span className="shrink-0 tabular-nums" data-block="tg-told-place-far">· {far(p.away, lang)}</span>}
              </span>
            ) : null}
          </TgRowView>
        )
      })}
    </TgGroup>
  )
}
