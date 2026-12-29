"use client"
// @local — «Карта дня»: where the person is to be and when to set off (core step 1006-6; Roma, 2026-12-23, Telegram 3955 to the picture: «Да это то
// что нужно»; 3916 — what runs at the same minutes opens down). The stops numbered on their own street map and the roads between them; under it the
// two answers of this minute — when to leave, does the day hold together; then the day in its order, and what never came onto the map. The roads
// are the engine's count (`tg/api/day?ways=`), the minute is the window's clock (`useClock()`): one that passes asks nobody. No map, no home, no engine — it says so and
// shows the order that is known. Bound to the day's screens.

import { Bike, CarFront, Check, Clock, Footprints, House, Map as MapIcon, MapPinOff, RouteOff, TriangleAlert } from "lucide-react"
import Link from "@/components/tg/tg-link.client"
import { type ReactNode, useMemo, useState } from "react"
import { type Pin, type RoadLine, StreetMap } from "@/components/maps/street-map.client"
import { TgGroup } from "@/components/tg/tg-list.client"
import { TgRowView } from "@/components/tg/tg-row"
import { EmptyState } from "@/components/ui/empty-state"
import { Skeleton } from "@/components/ui/skeleton"
import { clockOf, lastsWords } from "@/lib/day-words.mjs"
import { stopsOf } from "@/lib/day/shown.mjs"
import { type Road, threadOf } from "@/lib/day/thread.mjs"
import type { NoWays } from "@/lib/day/ways.mjs"
import { mapsHref } from "@/lib/maps/words.mjs"
import type { DayTrip as Trip } from "../../../_components/tg-day-data.client"
import type { RoadBy, RoadCount } from "../../../_components/tg-road-door.client"
import { roadLine } from "../../../_components/tg-road-line.i18n"
import type { DayTimeless } from "../../../_libs/day"
import { fill, plural } from "../../../_libs/words"
import { useActing } from "./acts.client"
import { ClosedAhead } from "./closed.client"
import type { DayOpen } from "./beside.client"
import { areaOf, useGround, within } from "../../../_components/tg-ground.client"
import type { DayMatter, Roads } from "./matters"
import { type DayStop, DayThread, type DayTrip, type ThreadRow } from "./thread.client"
import type { DayUi } from "./ui.i18n"

type Thread = ReturnType<typeof threadOf<DayMatter, Trip>>
type Way = Road<DayMatter, Trip>

const I = "size-[18px]"
const GOES = { car: CarFront, foot: Footprints, bicycle: Bike }
const clock = (m: number) => clockOf(((m % 1440) + 1440) % 1440)

/** The stops and the roads on the person's own map; none of these places on it — the way to load one. */
function Picture({ thread, roads, numbers, lang, ui }: { thread: Thread; roads: Roads | null; numbers: Map<string, number>; lang: string; ui: DayUi }) {
  const ground = useGround(lang)
  const [drawn, setDrawn] = useState(true)
  const ways = [thread.start, ...thread.rows.flatMap((r) => [r.trip, r.home?.trip ?? null])].filter((w): w is Way => w !== null)
  const home = roads?.home && ways.some((w) => !w.from || !w.to) ? roads.home : null
  const points = [...(home ? [home] : []), ...thread.rows.map((r) => r.stop.point as { lat: number; lon: number })]
  if (!ground) return <Skeleton className="h-80 w-full rounded-none" />
  const area = areaOf(ground.areas, points)
  if (!area) return <TgRowView hint={ui.way.loadHint} href={mapsHref(lang)} media={<MapIcon aria-hidden className={I} />} title={ui.way.load} tone="green" />
  if (!drawn) return null
  const here = (p: { lat: number; lon: number } | null | undefined) => Boolean(p && within(area, p))
  const pins: Pin[] = [
    ...thread.rows.filter((r) => here(r.stop.point)).map((r): Pin => {
      const n = numbers.get(r.stop.id)
      return { id: r.stop.id, ...(r.stop.point as { lat: number; lon: number }), look: r.state === "late" ? "stop-late" : r.state === "ahead" ? "stop" : "stop-done", ...(n ? { text: String(n) } : {}) }
    }),
    ...(home && here(home) ? [{ id: "home", ...home, look: "home" as const }] : []),
  ]
  const lines: RoadLine[] = ways.filter((w) => w.trip.line && here(w.from ? w.from.point : home) && here(w.to ? w.to.point : home))
    .map((w) => ({ look: w.state === "late" || w.state === "done" ? w.state : "ahead", points: w.trip.line as [number, number][] }))
  const fit = [...points.filter(here), ...lines.flatMap((l) => l.points.map(([lon, lat]) => ({ lat, lon })))]
  return (
    <div data-block="tg-map-picture" data-lines={lines.length} data-pins={pins.length}>
      <StreetMap
        base={`/${lang}/tg/api/maps/picture`} box={area.box} className="h-80 w-full" label={ui.map.title} lang={lang} lines={lines} onFail={() => setDrawn(false)} pins={pins} sea={area.sea} zoom={14}
        {...(points.length === 1 && fit.length === 1 ? { eye: fit[0] } : { fit })}
      />
    </div>
  )
}

/** The two rows under the map while the roads are counted: nothing jumps when they come. */
const Counting = ({ label }: { label: string }) => (
  <div aria-busy="true" aria-label={label} className="flex min-h-14 items-center gap-3 px-4 py-2.5" data-block="tg-map-counting" role="status">
    <Skeleton className="size-9 shrink-0 rounded-[10px]" />
    <span className="flex flex-1 flex-col gap-2" data-block="tg-map-counting-words"><Skeleton className="h-3.5 w-1/2" /><Skeleton className="h-3 w-2/3" /></span>
  </div>
)

/** `now` — the minute; −1 for a day ahead, 1441 for one behind. `offer` — a day with nothing of the person's: the way to plan it; `lighter` — what would make it
 *  simpler, above the map (offer.client.tsx). */
export function DayMap({ matters, timeless, roads, wait, away, again, now, today, offer, lighter, done, lang, ui }: {
  matters: DayMatter[]; timeless: DayTimeless[]; roads: Roads | null; wait: boolean; away: NoWays["away"] | null; again: () => void
  now: number; today: boolean; offer: ReactNode; lighter: ReactNode; done: (entry: string, back?: boolean) => Promise<boolean>; lang: string; ui: DayUi
}) {
  const acting = useActing(done)
  const thread = useMemo(() => threadOf<DayMatter, Trip>(matters, roads, now), [matters, roads, now])
  const w = roads?.by === "foot" ? { ...ui.map, ...ui.map.walk } : ui.map
  const numbers = new Map(stopsOf(thread.rows.map((r) => r.stop)).map((m, i) => [m.id, i + 1]))
  const lasts = (minutes: number) => lastsWords(minutes, lang)
  const onWay = (r: Way) => (r.trip.rough ? fill(w.rough, { d: lasts(r.trip.minutes) }) : lasts(r.trip.minutes))
  const spare = roads?.spare ?? 0
  const left = (r: Way) => ({ a: lasts((r.trip.slack ?? 0) + spare), b: lasts(spare) })
  const missing = (n: number) => (n < 60 ? plural(w.late, n, lang) : fill(w.lateLong, { d: lasts(n) }))

  const open = (list: DayMatter[]): DayOpen | null => (list.length ? {
    label: w.same,
    beside: list.map((m) => {
      const span = fill(w.span, { a: clockOf(m.from), b: clock(m.to) })
      return { id: m.id, title: m.title, chat: m.chat, why: m.done ? fill(w.closed, { w: span }) : m.itself ? fill(w.itself, { t: clock(m.to) }) : span }
    }),
  } : null)
  const tripRow = (r: Way): DayTrip => {
    const go = fill(r.to ? w.go : w.goHome, { d: onWay(r) })
    const why = r.from ? fill(spare ? w.why : w.whyBare, { m: r.from.title, t: clock(r.from.to), d: onWay(r), s: lasts(spare) }) : null
    return {
      leave: clock(r.leave), state: r.state, now: r.on ? ui.now : null, open: open(r.beside), title: r.state === "late" ? missing(r.trip.short) : r.state === "thin" ? w.thin : go,
      hint: r.state === "late" ? why : r.state === "thin" ? `${go}, ${fill(w.less, left(r))}` : null,
    }
  }
  const stopRow = ({ stop: m, state, on, beside }: Thread["rows"][number]): DayStop => ({
    id: m.id, n: numbers.get(m.id) ?? 0, title: m.title, time: clockOf(m.from), state, now: on ? ui.now : null, moved: m.movedTo, mark: m.movedTo ? null : m.mark, matter: m, open: open(beside),
    hint: m.movedTo ? m.place ?? null : fill(m.assumed ? w.about : w.until, { p: m.place ?? "", t: clock(m.to) }),
  })
  const end = thread.rows.at(-1), back = end?.home ? null : end?.trip ?? null
  const rows: ThreadRow[] = [
    ...(thread.start ? [{ stop: { id: "home", n: null, title: roads?.homeName ?? "", hint: null, time: null, state: thread.start.state === "done" ? "done" as const : "ahead" as const }, trip: tripRow(thread.start) }] : []),
    ...thread.rows.flatMap((r): ThreadRow[] => [
      { stop: stopRow(r), trip: r.trip ? tripRow(r.trip) : null },
      // a long gap is spent at home, and what they do there stands inside
      ...(r.home ? [{ stop: { id: `home-${r.stop.id}`, n: null, title: w.back, hint: null, time: clock(r.home.from), state: r.home.state, now: r.home.on ? ui.now : null, open: open(r.home.beside) }, trip: tripRow(r.home.trip) }] : []),
    ]),
    ...(back && !back.to ? [{ stop: { id: "back", n: null, title: w.back, hint: null, time: clock(back.arrive), state: back.state === "done" ? "done" as const : "ahead" as const }, trip: null }] : []),
  ]
  const off = [
    ...thread.off.map((m) => ({ id: m.id, title: m.title, href: m.chat, hint: fill(w.noPlace, { t: clockOf(m.from) }), mark: m.movedTo ? null : m.mark, Icon: MapPinOff })),
    ...timeless.filter((m) => !m.done).map((m) => ({ id: m.id, title: m.title, href: m.chat, hint: w.noTime, mark: null, Icon: Clock })),
  ]
  const missed = off.length ? (
    <TgGroup title={w.off}>{off.map(({ id, Icon, ...r }, i) => <TgRowView {...r} divided={i > 0} key={id} media={<Icon aria-hidden className={I} />} tone="gray" />)}</TgGroup>
  ) : null
  const closed = <ClosedAhead {...acting} lang={lang} matters={matters} now={now} words={ui} />

  if (!rows.length) {
    return (
      <div className="flex flex-1 flex-col gap-6 px-3 pb-10" data-block="tg-map" data-roads="none">
        {lighter}
        <EmptyState action={offer ? <div className="mt-2" data-block="tg-map-offer">{offer}</div> : undefined} data-block="n0wh3" {...(now > 1440 ? { title: w.nowherePast } : { title: w.nowhere, hint: w.nowhereHint })} />
        {closed}
        {missed}
      </div>
    )
  }

  const { next, tight, verdict } = thread
  const Goes = GOES[(roads?.by ?? "car") as RoadBy]
  const soon = next && today ? next.leave - now : null
  const late = soon !== null && soon <= 0
  // past the last minute to set off in time: the plan has them on the way — «пора выезжать» would be said to a person at the wheel
  const road = late && next?.on && next.to !== null && now > next.to.from - next.trip.minutes
  const show = (id: string) => document.getElementById(`stop-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" })
  return (
    <div className="flex flex-1 flex-col gap-6 px-3 pb-10" data-block="tg-map" data-roads={roads ? "ready" : away ?? "wait"}>
      {lighter}
      <TgGroup>
        <Picture lang={lang} numbers={numbers} roads={roads} thread={thread} ui={ui} />
        {wait && !roads ? <Counting label={w.counting} /> : null}
        {next ? (
          <TgRowView
            divided hint={next.to ? fill(road ? w.by : w.to, { d: onWay(next), p: next.to.place ?? next.to.title, t: clockOf(next.to.from) }) : fill(w.toHome, { d: onWay(next) })} media={<Goes aria-hidden className={I} />}
            title={road ? w.road : late ? w.leaveNow : fill(w.leave, { t: clock(next.leave) })} tone={late && !road ? "orange" : "blue"}
            marks={soon !== null && soon > 0 ? <span className="text-[length:var(--fs-small)] text-muted-foreground tabular-nums" data-block="tg-map-soon">{fill(w.in, { d: lasts(soon) })}</span> : null}
          />
        ) : null}
        {verdict === "fits" && tight ? <TgRowView divided hint={tight.trip.slack ? fill(w.tightest, { d: lasts(tight.trip.slack) }) : w.exact} media={<Check aria-hidden className={I} />} title={w.fits} tone="green" /> : null}
        {verdict !== "fits" && tight?.to ? (
          <TgRowView
            divided hint={fill(verdict === "late" ? w.at : w.thinHint, { m: tight.to.title, t: clockOf(tight.to.from), ...left(tight) })} media={verdict === "late" ? <RouteOff aria-hidden className={I} /> : <TriangleAlert aria-hidden className={I} />}
            onPress={() => show(tight.to?.id ?? "")} title={verdict === "late" ? missing(tight.trip.short) : w.thin} tone={verdict === "late" ? "red" : "orange"}
          />
        ) : null}
        {away ? <TgRowView divided hint={w.noRoads} media={<RouteOff aria-hidden className={I} />} title={away === "none" ? w.noEngine : w.silent} tone="gray" {...(away === "none" ? {} : { aside: w.again, onPress: again })} /> : null}
        {roads && !roads.home ? <TgRowView divided hint={w.noHomeHint} href={`/${lang}/tg/maps/places`} media={<House aria-hidden className={I} />} title={w.noHome} tone="green" /> : null}
      </TgGroup>
      <TgGroup
        foot={roads ? (
          <p className="px-4 text-[length:var(--fs-small)] text-muted-foreground leading-normal" data-block="tg-map-foot">
            {[roads.why ? w.noStreets : roads.count === "line" ? w.line : null, `${roadLine({ by: roads.by as RoadBy, spare: roads.spare, count: roads.count as RoadCount }, lang)}.`, roads.count === "streets" && !roads.why ? w.traffic : null].filter(Boolean).join(" ")}{" "}
            <Link className="text-primary" href={`/${lang}/tg/maps/road`}>{w.change}</Link>
          </p>
        ) : null}
        title={w.order}
      >
        <DayThread {...acting} lang={lang} rows={rows} words={ui} />
      </TgGroup>
      {closed}
      {missed}
    </div>
  )
}
