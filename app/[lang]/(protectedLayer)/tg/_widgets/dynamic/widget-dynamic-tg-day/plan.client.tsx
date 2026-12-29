"use client"
// @local — «План»: a day is a matter (core step 1011-11; Roma, 2026-12-24, Telegram 4285, 4293): the chat of the day, its sheet, its map — one head, the calendar in it changes the day and so the chat. The talk opens
// first. The sheet and the map read the day's own door; the talk — the planner's. Bound to this widget.

import { useCallback, useEffect, useMemo, useState } from "react"
import { dayLine } from "@/lib/day-words.mjs"
import { TgDayActs } from "@/components/tg/tg-day-pick.client"
import { useTgDay } from "../../../_components/tg-day.client"
import { useDayData, useDayOffer, useDayWays } from "../../../_components/tg-day-data.client"
import type { TgDayUi } from "../../../_components/tg-day.i18n"
import type { PlaceFinderUi } from "../../../_components/tg-place-finder.i18n"
import { type TgSide, TgSides } from "../../../_components/tg-sides.client"
import { DayMap } from "./map.client"
import { mattersOf, roadsOf, withLeave } from "./matters"
import { DayOfferCard } from "./offer.client"
import type { PlanUi } from "./plan.i18n"
import { PlanSheet } from "./plan-sheet.client"
import { PlanTalk, type TalkWords } from "./plan-talk.client"
import type { DayUi } from "./ui.i18n"
import { DayWait } from "./wait"

/** What the address asked for at the opening: `?change=<matter>` — «Изменить» of a card, `?side=map`, `?offer=<id>` — «Запланировать» under an ordinary answer in the bot. Read once, then the address forgets it. */
function asked(name: string): string | null {
  const url = new URL(window.location.href), v = url.searchParams.get(name)
  return v && /^[A-Za-z0-9_-]{1,64}$/.test(v) ? v : null
}

export function PlanScreen({ lang, ui, plan, words, talk, finder, now }: { lang: string; ui: DayUi; plan: PlanUi; words: TgDayUi; talk: TalkWords; finder: PlaceFinderUi; now: number }) {
  const { day: iso, today, pick, clock } = useTgDay()
  const [side, setSide] = useState<TgSide>(() => { const s = asked("side"); return s === "map" || s === "artifact" ? s : "chat" })
  const [change, setChange] = useState<string | null>(() => asked("change"))
  const [offer] = useState<string | null>(() => asked("offer"))
  useEffect(() => { const url = new URL(window.location.href); for (const k of ["change", "side", "offer"]) url.searchParams.delete(k); window.history.replaceState(window.history.state, "", url) }, [])
  const { day, planned, state, again, done } = useDayData(lang, iso)
  const onMap = side === "map" ? day : null, ahead = iso >= today
  const { ways, away, again: roadsAgain, state: counted } = useDayWays(lang, iso, onMap)
  const roads = useMemo(() => roadsOf(ways, iso, clock), [ways, iso, clock])
  const matters = useMemo(() => withLeave(day ? mattersOf(day, iso, lang, clock) : [], roads), [day, iso, today, lang, roads, clock])
  const timeless = useMemo(() => day?.timeless.filter((t) => !t.check) ?? [], [day])
  const lighter = useDayOffer(lang, iso, onMap, ahead, again)
  // the sheet and the map show what the talk has just agreed
  const turn = useCallback((s: TgSide) => { setSide(s); window.scrollTo({ top: 0 }); if (s !== "chat") void again() }, [again])
  return (
    <div className="flex min-h-dvh flex-col" data-app-column="" data-block="tg-plan" data-tg-side={side} data-tg-wallpaper={side === "chat" ? "" : undefined}>
      <TgSides acts={<TgDayActs day={iso} lang={lang} onPick={pick} planned={planned} today={today} words={words} />} crumb={ui.plan} onChange={turn} title={dayLine(iso, today, lang)} value={side} words={plan.sides} />
      {side === "chat" ? (
        <PlanTalk change={change} offer={offer} day={iso} finder={finder} key={iso} lang={lang} onChanged={() => setChange(null)} onToday={() => pick(today)} talk={talk} today={today} ui={plan} way={ui.way} />
      ) : !day ? (
        <div className="px-3 pt-2" data-block="tg-plan-day">{state === "failed" ? <p className="px-4 text-muted-foreground" data-block="pl1fl" role="alert">{ui.failed}</p> : <DayWait label={ui.reading} map={side === "map"} />}</div>
      ) : side === "map" ? (
        <DayMap again={roadsAgain} away={away} done={done} key={iso} lang={lang} lighter={<DayOfferCard {...lighter} ui={ui} />} matters={matters} now={iso === today ? now : ahead ? -1 : 1441} offer={null} roads={roads} timeless={timeless} today={iso === today} ui={ui} wait={counted === "wait"} />
      ) : (
        <PlanSheet day={iso} done={done} key={iso} lang={lang} matters={matters} timeless={timeless} ui={plan.sheet} words={ui} />
      )}
    </div>
  )
}
