// @local — the rows of the day's door as «План», «Дела» and «Карта дня» draw them (core step 1006-4): in the minutes of the day on the wall of
// this element's person (the clock is handed in), the moved ones with the words of where they stand now. Pure; bound to this widget.

import type { TgTone } from "@/components/tg/tg-tone"
import type { PageClock } from "@/lib/clock-window.mjs"
import { dayWords } from "@/lib/day-words.mjs"
import { inMinutes } from "@/lib/day/shown.mjs"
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

export function mattersOf(day: Day, iso: string, lang: string, clock: PageClock): DayMatter[] {
  const span = clock.spanOf(iso)
  return inMinutes(day.matters, (at) => clock.minuteIn(at, span)).map(({ place, text, movedTo, ...r }) => {
    const here = movedTo !== null && movedTo >= span.from && movedTo < span.to
    const to = movedTo === null ? null : movedTo * 1000, hour = to === null ? "" : clock.timeAt(to)
    return {
      ...r, text: text ?? undefined, place: place?.name, point: place?.lat !== undefined && place.lon !== undefined ? { lat: place.lat, lon: place.lon } : null,
      movedTo: to === null ? null : here ? hour : `${dayWords(clock.dayAt(to), clock.today(), lang)}, ${hour}`, movedAt: here && movedTo !== null ? clock.minuteIn(movedTo, span) : null,
    }
  })
}

/** The roads of the day in its minutes (1006-6); a road out of home may begin before the day does. */
export type Roads = Omit<Ways, "trips"> & { trips: DayTrip[] }
export function roadsOf(ways: Ways | null, iso: string, clock: PageClock): Roads | null {
  const span = clock.spanOf(iso)
  return ways && { ...ways, trips: ways.trips.map((t) => ({ ...t, leave: t.leave === null ? null : clock.minuteIn(t.leave, span) })) }
}
/** The matters with the minute to set off for each: the dotted line before a row of «Дела», «свободно до» of both. */
export function withLeave(matters: DayMatter[], roads: Roads | null): DayMatter[] {
  const leave = new Map((roads?.trips ?? []).flatMap((t) => (t.to !== null && t.leave !== null ? [[t.to, t.leave] as const] : [])))
  return leave.size ? matters.map((m) => (leave.has(m.id) ? { ...m, leave: leave.get(m.id) } : m)) : matters
}
