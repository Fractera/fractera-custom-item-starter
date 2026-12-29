// @local — the rows of the day's door as «План», «Дела» and «Карта дня» draw them (core step 1006-4): in the minutes of the day on this phone's
// wall, the moved ones with the words of where they stand now. Pure; bound to this widget.

import type { TgTone } from "@/components/tg/tg-tone"
import { clockOf, dayWords, isoOf } from "@/lib/day-words.mjs"
import { inMinutes, minuteIn, spanOf } from "@/lib/day/shown.mjs"
import type { DayTrip, Ways } from "../../../_components/tg-day-data.client"
import type { Day } from "../../../_libs/day"

/** A matter of a day, in its minutes. `leave` — when to set off for it; `itself` — it runs without the person; `movedTo` — it was to be then and
 *  stands elsewhere now, in words (`movedAt` — its minute when it is this same day); `entry` — what «Выполнено» closes, none — nothing to close. */
export type DayMatter = {
  id: string; title: string; path: string; from: number; to: number; tone: TgTone; chat: string
  starts?: number; leave?: number; itself?: boolean; done?: boolean; doneAt?: number | null; assumed?: boolean; place?: string; point?: { lat: number; lon: number } | null; text?: string
  entry?: string | null; file?: string | null; icon?: string; movedTo?: string | null; movedAt?: number | null
  art?: string | null; arts?: number; cover?: string | null; /** by whose clock its hour lives, in words (1036-5) */ mark?: string | null
}

export function mattersOf(day: Day, iso: string, today: string, lang: string): DayMatter[] {
  const span = spanOf(iso)
  return inMinutes(day.matters, span).map(({ place, text, movedTo, ...r }) => {
    const here = movedTo !== null && movedTo >= span.from && movedTo < span.to
    const to = movedTo === null ? null : new Date(movedTo * 1000)
    const clock = to ? clockOf(to.getHours() * 60 + to.getMinutes()) : ""
    return {
      ...r, text: text ?? undefined, place: place?.name, point: place?.lat !== undefined && place.lon !== undefined ? { lat: place.lat, lon: place.lon } : null,
      movedTo: to ? (here ? clock : `${dayWords(isoOf(to), today, lang)}, ${clock}`) : null, movedAt: here && movedTo !== null ? minuteIn(movedTo, span) : null,
    }
  })
}

/** The roads of the day in its minutes (1006-6); a road out of home may begin before the day does. */
export type Roads = Omit<Ways, "trips"> & { trips: DayTrip[] }
export function roadsOf(ways: Ways | null, iso: string): Roads | null {
  const span = spanOf(iso)
  return ways && { ...ways, trips: ways.trips.map((t) => ({ ...t, leave: t.leave === null ? null : minuteIn(t.leave, span) })) }
}
/** The matters with the minute to set off for each: the dotted line before a row of «Дела», «свободно до» of both. */
export function withLeave(matters: DayMatter[], roads: Roads | null): DayMatter[] {
  const leave = new Map((roads?.trips ?? []).flatMap((t) => (t.to !== null && t.leave !== null ? [[t.to, t.leave] as const] : [])))
  return leave.size ? matters.map((m) => (leave.has(m.id) ? { ...m, leave: leave.get(m.id) } : m)) : matters
}
