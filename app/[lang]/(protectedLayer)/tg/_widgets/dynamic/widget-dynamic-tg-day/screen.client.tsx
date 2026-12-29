"use client"
// @local — the screens of a day (core steps 1006-4, 1006-6, 1011-11; Roma, Telegram 3955, 4285, 4293). «План» — the day as a matter: its chat, its sheet, its map (plan.client.tsx). «Дела» — one clock with its
// scale and everything that runs at its minute; «Карта дня» has no scale: its roads come after the day and give «Дела» their «leave by». The day opens at this minute, another day at its first matter;
// the needle that stands at «now» goes with the clock of this element's person (1036-5), and nothing is asked of the server for it. Bound to this widget (index.tsx).

import { MessageCirclePlus, RotateCw } from "lucide-react"
import Link from "@/components/tg/tg-link.client"
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Button, buttonVariants } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { useClock } from "@/lib/clock.client"
import { dotsOf, openAt } from "@/lib/day/shown.mjs"
import { cn } from "@/lib/utils"
import type { DayTimeless } from "../../../_libs/day"
import { TgDayBar, useTgDay } from "../../../_components/tg-day.client"
import { useDayData, useDayOffer, useDayWays } from "../../../_components/tg-day-data.client"
import type { TgDayUi } from "../../../_components/tg-day.i18n"
import { TgMailDay } from "../../../_components/tg-mail-row.client"
import type { MailRowUi } from "../../../_components/tg-mail-row.i18n"
import type { PlaceFinderUi } from "../../../_components/tg-place-finder.i18n"
import { dialTo, TgDial } from "../../../_components/tg-dial.client"
import { useActing } from "./acts.client"
import { DayBoard } from "./board.client"
import { DayMap } from "./map.client"
import { type DayMatter, mattersOf, roadsOf, withLeave } from "./matters"
import { DayOfferCard } from "./offer.client"
import { PlanScreen } from "./plan.client"
import type { PlanUi } from "./plan.i18n"
import type { TalkWords } from "./plan-talk.client"
import { useStable } from "./stable.client"
import { TimelessRows } from "./timeless"
import type { DayUi } from "./ui.i18n"
import { DayWait } from "./wait"

export type DayScreenProps = { which: "plan" | "deeds" | "map"; lang: string; ui: DayUi; plan: PlanUi; talk: TalkWords; finder: PlaceFinderUi; words: TgDayUi; mail: MailRowUi }

/** The minute on the wall of this element's person, moving while the screen is seen. */
function useMinute(): number {
  const clock = useClock(), minuteNow = useCallback(() => { const [h, m] = clock.timeAt(clock.now()).split(":").map(Number); return h * 60 + m }, [clock])
  const [m, set] = useState(minuteNow)
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const tick = () => { set(minuteNow()); timer = setTimeout(tick, 60_050 - (clock.now() % 60_000)) }
    tick()
    const back = () => { if (!document.hidden) set(minuteNow()) }
    document.addEventListener("visibilitychange", back)
    return () => { clearTimeout(timer); document.removeEventListener("visibilitychange", back) }
  }, [clock, minuteNow])
  return m
}

/** Where the clock stands for a day: this minute — today; before its first — a day ahead; past its last — one behind. */
const minuteOf = (now: number | null, over: boolean) => now ?? (over ? 1441 : -1)

function Deeds({ lang, ui, iso, over, now, matters, timeless, offer, done }: { lang: string; ui: DayUi; iso: string; over: boolean; offer: ReactNode; now: number | null; matters: DayMatter[]; timeless: DayTimeless[]; done: (entry: string, back?: boolean) => Promise<boolean> }) {
  const [value, set] = useState(() => openAt(matters, now))
  const acting = useActing(done)
  const [sheet, setSheet] = useState(false)
  const stood = useRef(now)
  useEffect(() => {
    if (now !== null && stood.current !== null && now !== stood.current && value === stood.current) dialTo(now)
    stood.current = now
  }, [now, value])
  const openTimeless = useStable(() => setSheet(true))
  const dots = useMemo(() => dotsOf(matters, (to) => (now === null ? over : to <= now)), [matters, now, over])
  return (
    <>
      <TgDial key={iso} marks={dots} now={now} onChange={set} value={value} words={ui.dial} />
      <DayBoard {...acting} at={value} day={matters} lang={lang} now={now} offer={offer} onGo={dialTo} onTimeless={openTimeless} timeless={timeless} words={ui} />
      <Sheet onOpenChange={setSheet} open={sheet}>
        <SheetContent className="max-h-[86dvh] gap-0 rounded-t-2xl border-0 bg-[var(--tg-card)] p-0" data-block="tg-day-timeless" onOpenAutoFocus={(e) => e.preventDefault()} side="bottom">
          <SheetHeader className="gap-0.5 px-4 pt-4 pb-2"><SheetTitle className="text-[length:var(--fs-h3)]">{ui.timelessTitle}</SheetTitle><SheetDescription className="text-[length:var(--fs-small)]">{ui.timelessLine}</SheetDescription></SheetHeader>
          <div className="min-h-0 overflow-y-auto px-4 pb-8" data-block="tg-day-timeless-body"><TimelessRows list={timeless} /></div>
        </SheetContent>
      </Sheet>
    </>
  )
}

/** A day is planned in words: its own chat opens (the chat of the day chosen here — the window remembers it). */
const PlanIt = ({ lang, iso, words }: { lang: string; iso: string; words: TgDayUi }) => <Link className={buttonVariants({ className: "h-11" })} href={`/${lang}/tg/plan?day=${iso}`}><MessageCirclePlus aria-hidden className="size-4" />{words.plan}</Link>

export function TgDayScreen(p: DayScreenProps) {
  const now = useMinute()
  return p.which === "plan" ? <PlanScreen finder={p.finder} lang={p.lang} now={now} plan={p.plan} talk={p.talk} ui={p.ui} words={p.words} /> : <DayScreen lang={p.lang} mail={p.mail} minute={now} ui={p.ui} which={p.which} words={p.words} />
}

function DayScreen({ which, lang, ui, words, minute, mail }: Pick<DayScreenProps, "lang" | "ui" | "words" | "mail"> & { which: "deeds" | "map"; minute: number }) {
  const { day: iso, today, pick, clock } = useTgDay()
  const { day, planned, state, again, done } = useDayData(lang, iso)
  const { ways, away, again: roadsAgain, state: counted } = useDayWays(lang, iso, day)
  const roads = useMemo(() => roadsOf(ways, iso, clock), [ways, iso, clock])
  const matters = useMemo(() => withLeave(day ? mattersOf(day, iso, lang, clock) : [], roads), [day, iso, today, lang, roads, clock])
  // a check of the code is no matter of this day: it is on the calendar, and its reminder comes by itself
  const timeless = useMemo(() => day?.timeless.filter((t) => !t.check) ?? [], [day])
  const bare = day !== null && !matters.length && !timeless.length
  const ahead = iso >= today
  const lighter = useDayOffer(lang, iso, which === "map" ? day : null, ahead, again)
  // nothing of the person's on a day that is not over: the agents' own work does not fill it
  const idle = day !== null && ahead && !matters.some((m) => !m.itself && !m.movedTo) && !timeless.length
  const offer = idle ? <PlanIt iso={iso} lang={lang} words={words} /> : null
  return (
    <div className={cn("flex flex-col gap-2", which === "deeds" && !bare ? "h-dvh" : "min-h-dvh")} data-app-column="" data-block="tg-day-screen" data-tg-day={bare ? "empty" : state}>
      <TgDayBar back={{ href: `/${lang}/tg`, label: ui.home }} day={iso} lang={lang} onPick={pick} planned={planned} title={which === "map" ? ui.map.title : ui[which]} today={today} words={words} />
      {/* 1015: the mail of a day is a matter of one day — the first of today's */}
      {which === "deeds" && iso === today ? <div className="px-3 empty:hidden" data-block="tg-day-mail"><TgMailDay lang={lang} ui={mail} /></div> : null}
      {bare ? (
        <div className="px-3" data-block="tg-day-empty"><EmptyState data-block="lko9e" action={offer ? <div className="mt-2" data-block="tg-day-empty-act">{offer}</div> : undefined} hint={ahead ? words.planHint : undefined} title={ahead ? ui.emptyAhead : ui.emptyPast} /></div>
      ) : day && which === "map" ? (
        <DayMap again={roadsAgain} away={away} done={done} key={iso} lang={lang} lighter={<DayOfferCard {...lighter} ui={ui} />} matters={matters} now={minuteOf(iso === today ? minute : null, !ahead)} offer={offer} roads={roads} timeless={timeless} today={iso === today} ui={ui} wait={counted === "wait"} />
      ) : day ? (
        <Deeds done={done} iso={iso} key={iso} lang={lang} matters={matters} now={iso === today ? minute : null} offer={offer} over={!ahead} timeless={timeless} ui={ui} />
      ) : state === "failed" ? (
        <div className="px-3" data-block="tg-day-failed"><EmptyState data-block="hlgll" action={<Button className="mt-2 h-11" onClick={() => void again()} variant="secondary"><RotateCw aria-hidden className="size-4" />{ui.again}</Button>} title={ui.failed} /></div>
      ) : <DayWait label={ui.reading} map={which === "map"} />}
    </div>
  )
}
