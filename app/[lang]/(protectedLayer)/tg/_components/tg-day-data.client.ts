"use client"
// @local — a day's data in the window (core step 1006-3): read once per day at the opening and again when the person comes back to the window, kept
// while it is open, so the three screens and the home show the same day without a second wait. Never on a timer. Bound to the /tg branch.

import { useCallback, useEffect, useState } from "react"
import { isoOf } from "@/lib/day-words.mjs"
import { monthsOf, spanOf } from "@/lib/day/shown.mjs"
import type { Day } from "../_libs/day"

const FRESH = 20_000 // an answer this young serves the next screen of the same window
const kept = new Map<string, { at: number; day: Day }>()
let dots: string[] = [] // the days that hold something, of every month asked so far

/** The day `YYYY-MM-DD`, the days with a dot, and «Выполнено» of a row. `state`: wait · ready · failed (nothing to show). */
export function useDayData(lang: string, iso: string) {
  const [, redraw] = useState(0)
  const [failed, setFailed] = useState<string | null>(null)
  const door = `/${lang}/tg/api/day`
  const read = useCallback(async (force = false) => {
    const had = kept.get(iso)
    if (had && !force && Date.now() - had.at < FRESH) return
    const s = spanOf(iso), m = monthsOf(iso)
    try {
      const r = await fetch(`${door}?from=${s.from}&to=${s.to}&mfrom=${m.from}&mto=${m.to}`, { cache: "no-store" })
      const b = (await r.json()) as Day & { ok: boolean }
      if (!r.ok || !b.ok) throw new Error(String(r.status))
      kept.set(iso, { at: Date.now(), day: b })
      const asked = (d: string) => { const { from } = spanOf(d); return from >= m.from && from < m.to }
      dots = [...new Set([...dots.filter((d) => !asked(d)), ...(b.planned ?? []).map((t) => isoOf(new Date(t * 1000)))])]
      setFailed(null)
    } catch { setFailed(iso) }
    redraw((n) => n + 1)
  }, [door, iso])
  useEffect(() => {
    void read()
    const back = () => { if (!document.hidden) void read() }
    document.addEventListener("visibilitychange", back)
    return () => document.removeEventListener("visibilitychange", back)
  }, [read])
  /** Closes a row of this day; → did it go. */
  const done = async (entry: string) => {
    try {
      const r = await fetch(door, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ do: "done", entry, from: spanOf(iso).from }) })
      if (!r.ok) return false
      await read(true)
      return true
    } catch { return false }
  }
  const day = kept.get(iso)?.day ?? null
  return { day, planned: dots, state: day ? ("ready" as const) : failed === iso ? ("failed" as const) : ("wait" as const), again: () => read(true), done }
}
