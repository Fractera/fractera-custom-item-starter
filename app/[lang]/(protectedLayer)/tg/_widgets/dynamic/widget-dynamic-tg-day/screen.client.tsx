"use client"
// @local — «План», «Дела» and «Карта дня» on the person's real day (core steps 1006-4, 1006-6; Roma, 2026-12-23, Telegram 3955 to three pictures: «Да это то что нужно»):
// one day by one door, one clock with its scale, and under it the moment («План») or everything that runs beside it («Дела»); «Карта дня» has no
// scale — its roads (map.client.tsx) come after the day, and give the other two their «leave by». The day opens at
// this minute, another day at its first matter; the needle that stands at «now» goes with the phone's clock — a clock that stood would lie — and
// nothing is asked of the server for it. «+N» leads to «Дела» at the same minute. Bound to this widget (index.tsx).

import { MessageCirclePlus, RotateCw } from "lucide-react"
import Link from "next/link"
import { memo, type ReactNode, useEffect, useMemo, useRef, useState } from "react"
import { Button, buttonVariants } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { dayWords } from "@/lib/day-words.mjs"
import { dotsOf, nextAfter, openAt, ownAt, runsAt, stopBefore, stopsOf } from "@/lib/day/shown.mjs"
import { cn } from "@/lib/utils"
import type { DayTimeless } from "../../../_libs/day"
import { TgDayBar, useTgDay } from "../../../_components/tg-day.client"
import { useDayData, useDayOffer, useDayWays } from "../../../_components/tg-day-data.client"
import type { TgDayUi } from "../../../_components/tg-day.i18n"
import { dialTo, TgDial } from "../../../_components/tg-dial.client"
import { toTgChat, useInsideTelegram } from "../../../_components/tg-to-chat.client"
import { type Acting, useActing } from "./acts.client"
import { DayBoard } from "./board.client"
import { ArtifactFace, MapFace, type Road, TalkFace, type TalkWords } from "./faces.client"
import { DayMap } from "./map.client"
import { type DayMatter, mattersOf, roadsOf, withLeave } from "./matters"
import { DayOfferCard } from "./offer.client"
import { type Face, FaceTabs, FreeSheet, MomentSheet, TimelessRows } from "./moment.client"
import { useStable } from "./stable.client"
import type { DayUi } from "./ui.i18n"
import { DayWait } from "./wait"
import type { Stop } from "./way.client"

type Common = { which: "plan" | "deeds" | "map"; lang: string; ui: DayUi; talk: TalkWords; icons: Record<string, ReactNode> }

const minuteNow = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes() }
/** This phone's minute, moving with its clock while the screen is seen. */
function useMinute(): number {
  const [m, set] = useState(minuteNow)
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const tick = () => { set(minuteNow()); timer = setTimeout(tick, 60_050 - (Date.now() % 60_000)) }
    timer = setTimeout(tick, 60_050 - (Date.now() % 60_000))
    const back = () => { if (!document.hidden) set(minuteNow()) }
    document.addEventListener("visibilitychange", back)
    return () => { clearTimeout(timer); document.removeEventListener("visibilitychange", back) }
  }, [])
  return m
}

/** The road to this matter's place: the stop before it this day, each with its number in the day's order; none — no point on the map. */
function roadTo(matters: DayMatter[], own: DayMatter | null, now: number): Road | null {
  const stops = stopsOf(matters, now)
  const stop = (m: DayMatter | null): Stop | null => (m?.point ? { name: m.place ?? m.title, ...m.point, n: stops.indexOf(m) + 1 } : null)
  const to = stop(own)
  return own && to ? { to, before: stop(stopBefore(matters, own, now)) } : null
}

/** Where the clock stands for a day: this minute — today; before its first — a day ahead; past its last — one behind. */
const minuteOf = (now: number | null, over: boolean) => now ?? (over ? 1441 : -1)

/** The minute carried from «План» to «Дела» by «+N», once. */
let carried: { iso: string; at: number } | null = null
const takeCarried = (iso: string) => { const at = carried?.iso === iso ? carried.at : null; carried = null; return at }

function DayBody({ which, lang, ui, talk, icons, iso, over, now, matters, timeless, offer, done }: Common & {
  iso: string; over: boolean; offer: ReactNode; now: number | null; matters: DayMatter[]; timeless: DayTimeless[]; done: (entry: string) => Promise<boolean>
}) {
  const [value, set] = useState(() => takeCarried(iso) ?? openAt(matters, now))
  const [chosen, setFace] = useState<Face | null>(null)
  const { busy, failed, onDone } = useActing(done)
  const [sheet, setSheet] = useState(false)
  const stood = useRef(now)
  useEffect(() => {
    if (now !== null && stood.current !== null && now !== stood.current && value === stood.current) dialTo(now)
    stood.current = now
  }, [now, value])
  const carry = useStable(() => { carried = { iso, at: value } })
  const openTimeless = useStable(() => setSheet(true))
  const dots = useMemo(() => dotsOf(matters, (to) => (now === null ? over : to <= now)), [matters, now, over])
  const own = ownAt(matters, value)
  const road = useMemo(() => roadTo(matters, own, minuteOf(now, over)), [matters, own, now, over])
  const dial = <TgDial marks={dots} now={now} onChange={set} value={value} words={ui.dial} />
  if (which === "deeds") {
    return (
      <>
        {dial}
        <DayBoard at={value} busy={busy} day={matters} lang={lang} failed={failed} now={now} offer={offer} onDone={onDone} onGo={dialTo} onTimeless={openTimeless} timeless={timeless} words={ui} />
        <Sheet onOpenChange={setSheet} open={sheet}>
          <SheetContent className="max-h-[86dvh] gap-0 rounded-t-2xl border-0 bg-[var(--tg-card)] p-0" data-block="tg-day-timeless" onOpenAutoFocus={(e) => e.preventDefault()} side="bottom">
            <SheetHeader className="gap-0.5 px-4 pt-4 pb-2"><SheetTitle className="text-[length:var(--fs-h3)]">{ui.timelessTitle}</SheetTitle><SheetDescription className="text-[length:var(--fs-small)]">{ui.timelessLine}</SheetDescription></SheetHeader>
            <div className="min-h-0 overflow-y-auto px-4 pb-8" data-block="tg-day-timeless-body"><TimelessRows list={timeless} /></div>
          </SheetContent>
        </Sheet>
      </>
    )
  }

  const has: Face[] = own ? [...(own.file ? ["chat" as const] : []), "artifact", ...(road ? ["map" as const] : [])] : []
  const first: Face = own && !own.art && !road && !own.text && own.file ? "chat" : "artifact"
  const face = chosen && has.includes(chosen) ? chosen : has.length ? first : null
  const count = matters.filter((m) => m !== own && runsAt(m, value)).length
  return (
    <>
      <FaceTabs has={has} onChange={setFace} value={face} words={ui.faces} />
      {dial}
      <PlanSheet busy={busy} count={count} failed={failed} face={face} icons={icons} lang={lang} next={own ? null : nextAfter(matters, value)} offer={offer} onBeside={carry} onDone={onDone} own={own} road={road} talk={talk} timeless={timeless} ui={ui} />
    </>
  )
}

type SheetProps = Pick<Common, "lang" | "ui" | "talk" | "icons"> & Acting & { own: DayMatter | null; next: DayMatter | null; face: Face | null; road: Road | null; count: number; timeless: DayTimeless[]; offer: ReactNode; onBeside: () => void }
/** What stands under the dial of «План»: kept while the same matter stands under the needle. */
const PlanSheet = memo(function PlanSheet({ own, next, face, road, count, timeless, offer, onBeside, lang, ui, talk, icons, ...acting }: SheetProps) {
  const beside = { count, href: `/${lang}/tg/deeds`, onGo: onBeside }
  if (!own) return <FreeSheet beside={beside} next={next} offer={offer} onGo={dialTo} timeless={timeless} words={ui} />
  return (
    <MomentSheet {...acting} beside={beside} icons={icons} lang={lang} matter={own} words={ui}>
      {face === "chat" ? <TalkFace lang={lang} matter={own} talk={talk} ui={ui} /> : face === "map" && road ? <MapFace lang={lang} road={road} ui={ui} /> : <ArtifactFace lang={lang} matter={own} road={road} ui={ui} />}
    </MomentSheet>
  )
})

/** A day is planned in words: the chat opens with that day in the bot's line; outside Telegram — the projects, where a matter is born. */
function PlanIt({ lang, iso, today, ui, words }: { lang: string; iso: string; today: string; ui: DayUi; words: TgDayUi }) {
  const inside = useInsideTelegram()
  const sign = <><MessageCirclePlus aria-hidden className="size-4" />{words.plan}</>
  const ask = () => void toTgChat(lang, { path: [ui.plan, dayWords(iso, today, lang)], href: `/${lang}/tg/plan`, ask: words.planAsk })
  return inside ? <Button className="h-11" onClick={ask}>{sign}</Button> : <Link className={buttonVariants({ className: "h-11" })} href={`/${lang}/tg/projects`}>{sign}</Link>
}

export function TgDayScreen({ words, ...common }: Common & { words: TgDayUi }) {
  const { which, lang, ui } = common
  const { day: iso, today, pick } = useTgDay()
  const { day, planned, state, again, done } = useDayData(lang, iso)
  const minute = useMinute()
  const { ways, away, again: roadsAgain, state: counted } = useDayWays(lang, iso, day)
  const roads = useMemo(() => roadsOf(ways, iso), [ways, iso])
  const matters = useMemo(() => withLeave(day ? mattersOf(day, iso, today, lang) : [], roads), [day, iso, today, lang, roads])
  // a check of the code is no matter of this day: it is on the calendar, and its reminder comes by itself
  const timeless = useMemo(() => day?.timeless.filter((t) => !t.check) ?? [], [day])
  const bare = day !== null && !matters.length && !timeless.length
  const ahead = iso >= today
  const lighter = useDayOffer(lang, iso, which === "map" ? day : null, ahead, again)
  // nothing of the person's on a day that is not over: the agents' own work does not fill it
  const idle = day !== null && ahead && !matters.some((m) => !m.itself && !m.movedTo) && !timeless.length
  const offer = idle ? <PlanIt iso={iso} lang={lang} today={today} ui={ui} words={words} /> : null
  return (
    <div className={cn("flex flex-col gap-2", which === "deeds" && !bare ? "h-dvh" : "min-h-dvh has-[[data-block=tg-moment-talk]]:h-dvh")} data-app-column="" data-block="tg-day-screen" data-tg-day={bare ? "empty" : state}>
      <TgDayBar back={{ href: `/${lang}/tg`, label: ui.home }} day={iso} lang={lang} onPick={pick} planned={planned} title={which === "map" ? ui.map.title : ui[which]} today={today} words={words} />
      {bare ? (
        <div className="px-3" data-block="tg-day-empty"><EmptyState data-block="lko9e" action={offer ? <div className="mt-2" data-block="tg-day-empty-act">{offer}</div> : undefined} hint={ahead ? words.planHint : undefined} title={ahead ? ui.emptyAhead : ui.emptyPast} /></div>
      ) : day && which === "map" ? (
        <DayMap again={roadsAgain} away={away} done={done} key={iso} lang={lang} lighter={<DayOfferCard {...lighter} ui={ui} />} matters={matters} now={minuteOf(iso === today ? minute : null, !ahead)} offer={offer} roads={roads} timeless={timeless} today={iso === today} ui={ui} wait={counted === "wait"} />
      ) : day ? (
        <DayBody {...common} done={done} iso={iso} key={iso} matters={matters} now={iso === today ? minute : null} offer={offer} over={!ahead} timeless={timeless} />
      ) : state === "failed" ? (
        <div className="px-3" data-block="tg-day-failed"><EmptyState data-block="hlgll" action={<Button className="mt-2 h-11" onClick={() => void again()} variant="secondary"><RotateCw aria-hidden className="size-4" />{ui.again}</Button>} title={ui.failed} /></div>
      ) : <DayWait label={ui.reading} map={which === "map"} />}
    </div>
  )
}
