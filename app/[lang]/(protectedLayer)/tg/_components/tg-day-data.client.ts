"use client"
// @local — a day's data in the window (core step 1006-3): read once per day at the opening and again when the person comes back to the window, kept
// while it is open, so the three screens and the home show the same day without a second wait. Never on a timer. Bound to the /tg branch.

import { startTransition, useCallback, useEffect, useMemo, useState } from "react"
import { useClock } from "@/lib/clock.client"
import type { PageClock } from "@/lib/clock-window.mjs"
import { askDoor } from "@/lib/early-door.mjs"
import type { DayTrip, DayWays, NoWays } from "@/lib/day/ways.mjs"
import type { Day, DayOffer } from "../_libs/day"

const FRESH = 20_000 // an answer this young serves the next screen of the same window
const kept = new Map<number, { at: number; day: Day }>() // by the midnight a day begins with: by another clock it is another one
let dots: { of: PageClock | null; days: string[] } = { of: null, days: [] } // the days that hold something, of every month asked so far, on one wall

/** The day `YYYY-MM-DD`, the days with a dot, and «Выполнено» of a row. `state`: wait · ready · failed (nothing to show). */
export function useDayData(lang: string, iso: string) {
  const clock = useClock()
  const [, redraw] = useState(0)
  const [failed, setFailed] = useState<string | null>(null)
  const door = `/${lang}/tg/api/day`
  const read = useCallback(async (force = false) => {
    const s = clock.spanOf(iso), m = clock.monthsOf(iso), had = kept.get(s.from)
    if (had && !force && Date.now() - had.at < FRESH) return
    try {
      const r = await askDoor<Day & { ok: boolean }>(`${door}?from=${s.from}&to=${s.to}&mfrom=${m.from}&mto=${m.to}`, { fresh: force })
      const b = r.body
      if (!r.ok || !b.ok) throw new Error(String(r.status))
      kept.set(s.from, { at: Date.now(), day: b })
      const asked = (d: string) => { const { from } = clock.spanOf(d); return from >= m.from && from < m.to }
      dots = { of: clock, days: [...new Set([...(dots.of === clock ? dots.days.filter((d) => !asked(d)) : []), ...(b.planned ?? []).map((t) => clock.dayAt(t * 1000))])] }
      setFailed(null)
    } catch { setFailed(iso) }
    startTransition(() => redraw((n) => n + 1)) // 1013: an early answer never joins the waking of the screen
  }, [door, iso, clock])
  useEffect(() => {
    void read()
    const back = () => { if (!document.hidden) void read() }
    document.addEventListener("visibilitychange", back)
    return () => document.removeEventListener("visibilitychange", back)
  }, [read])
  /** Closes a row of this day, `back` — takes the tick back; → did it go. */
  const done = async (entry: string, back = false) => {
    try {
      const r = await fetch(door, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ do: back ? "undone" : "done", entry, from: clock.spanOf(iso).from }) })
      if (!r.ok) return false
      await read(true)
      return true
    } catch { return false }
  }
  const day = kept.get(clock.spanOf(iso).from)?.day ?? null
  return { day, planned: dots.days, state: day ? ("ready" as const) : failed === iso ? ("failed" as const) : ("wait" as const), again: () => read(true), done }
}

export type Ways = DayWays & { homeName?: string }
export type { DayTrip }
const roads = new Map<string, { at: number; ways: Ways }>()

/** The roads of a day (core step 1006-6): asked once its stops are known, and again when one of them changed or the person comes back; what was
 *  counted before stands until the new count is here. `state`: none — nowhere to go · wait · ready · away (the engine does not answer). */
export function useDayWays(lang: string, iso: string, day: Day | null) {
  const clock = useClock()
  const [, redraw] = useState(0)
  const [away, setAway] = useState<{ key: string; why: NoWays["away"] } | null>(null)
  const [turn, setTurn] = useState(0)
  const key = useMemo(() => {
    const stops = (day?.matters ?? []).filter((m) => !m.itself && m.place?.lat !== undefined)
    return stops.length ? `${clock.spanOf(iso).from}|${stops.map((m) => [m.id, m.from, m.to, m.done, m.movedTo, m.place?.lat, m.place?.lon].join(",")).join(";")}` : null
  }, [day, iso, clock])
  useEffect(() => {
    if (!key) return
    let live = true
    const read = async () => {
      const had = roads.get(key)
      if (had && Date.now() - had.at < FRESH) return
      const s = clock.spanOf(iso)
      const b = await fetch(`/${lang}/tg/api/day?from=${s.from}&to=${s.to}&ways=1`, { cache: "no-store" })
        .then((r) => r.json() as Promise<{ ok: boolean; ways?: Ways | NoWays }>).catch(() => null)
      if (b?.ok && b.ways?.ok) roads.set(key, { at: Date.now(), ways: b.ways })
      if (!live) return
      setAway(b?.ok && b.ways?.ok ? null : { key, why: b?.ways && !b.ways.ok ? b.ways.away : "silent" })
      redraw((n) => n + 1)
    }
    void read()
    const back = () => { if (!document.hidden) void read() }
    document.addEventListener("visibilitychange", back)
    return () => { live = false; document.removeEventListener("visibilitychange", back) }
  }, [key, lang, iso, turn, clock])
  const ways = key ? roads.get(key)?.ways ?? null : null
  const gone = away?.key === key ? away?.why ?? null : null
  return { ways, away: ways ? null : gone, again: () => { setAway(null); setTurn((n) => n + 1) }, state: !key ? ("none" as const) : ways ? ("ready" as const) : gone ? ("away" as const) : ("wait" as const) }
}

/** What a press made of a proposal: `line` — the door's words, its first line the outcome, the rest the new hours; `id` — taken, and may be put back. */
export type OfferDone = { line: string; id: string | null }
const offers = new Map<string, { at: number; offer: DayOffer | null }>()

/** What would make a day lighter (core step 1009, line 4): asked once the day is known, and again when its matters changed or the person comes back; a day behind asks
 *  nothing, a silent engine proposes nothing. `act` — one press on it, then the day is read again; after a refusal or a way back nothing else is proposed until
 *  this screen is opened anew: a person who has just said no is not asked the next thing. */
export function useDayOffer(lang: string, iso: string, day: Day | null, ahead: boolean, again: () => Promise<void>) {
  const clock = useClock()
  const [, redraw] = useState(0)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const [done, setDone] = useState<(OfferDone & { iso: string }) | null>(null)
  const [quiet, setQuiet] = useState<string | null>(null)
  const key = useMemo(() => {
    const own = [...(day?.matters ?? []).filter((m) => !m.itself && !m.movedTo && !m.done), ...(day?.timeless ?? []).filter((t) => !t.check && !t.done)]
    return ahead && quiet !== iso && own.length > 1 ? `${clock.spanOf(iso).from}|${own.map((m) => ["from" in m ? [m.from, m.to, m.place?.lat].join(",") : "", m.id].join(",")).join(";")}` : null
  }, [day, iso, ahead, quiet, clock])
  useEffect(() => {
    if (!key) return
    let live = true
    const read = async () => {
      const had = offers.get(key)
      if (had && Date.now() - had.at < FRESH) return
      const s = clock.spanOf(iso)
      const b = await fetch(`/${lang}/tg/api/day?from=${s.from}&to=${s.to}&offer=1`, { cache: "no-store" })
        .then((r) => r.json() as Promise<{ ok: boolean; offer?: DayOffer | null }>).catch(() => null)
      if (b?.ok) offers.set(key, { at: Date.now(), offer: b.offer ?? null })
      if (live) redraw((n) => n + 1)
    }
    void read()
    const back = () => { if (!document.hidden) void read() }
    document.addEventListener("visibilitychange", back)
    return () => { live = false; document.removeEventListener("visibilitychange", back) }
  }, [key, lang, iso, clock])
  const act = async (id: string, what: "accept" | "leave") => {
    setBusy(true)
    setFailed(false)
    const r = await fetch(`/${lang}/tg/api/day-ask`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, do: what }) })
      .then((x) => x.json() as Promise<{ ok: boolean; line?: string; gone?: boolean }>).catch(() => null)
    if (r?.ok) {
      offers.clear()
      if (what === "leave") setQuiet(iso)
      setDone(r.line && (what === "accept" || done) ? { line: r.line, id: what === "accept" && !r.gone ? id : null, iso } : null)
      await again()
    } else setFailed(true)
    setBusy(false)
    redraw((n) => n + 1)
  }
  return { offer: key ? offers.get(key)?.offer ?? null : null, done: done?.iso === iso ? done : null, busy, failed, act }
}
