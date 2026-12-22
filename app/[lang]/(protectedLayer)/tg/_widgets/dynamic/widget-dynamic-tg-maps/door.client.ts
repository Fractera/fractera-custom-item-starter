"use client"
// @local — the maps screen's talk with its door (core step 996): the chosen areas, a search with the weights, the two presses. Bound to this widget.

import { useCallback, useEffect, useRef, useState } from "react"

export type Area = {
  id: string; name: string; kind: string | null; country: string | null; box: number[] | null
  state: "none" | "loading" | "ready" | "failed" | "gone"; percent: number; why: string | null; bytes: number | null; date: string | null
  /** a point the person was at inside this area — the picture looks there */
  eye?: { lat: number; lon: number } | null
  /** only in a search: found by the phone's point or by the person's words — a square around a town they named is not «around me» */
  via?: "point" | "words"
}
export type Away = "none" | "silent" | null
type Answer = { ok?: boolean; areas?: Area[]; found?: Area[]; area?: Area; reason?: string | null; away?: Away }

const at = (lang: string) => `/${lang}/tg/api/maps`
async function call(url: string, init?: RequestInit): Promise<Answer> {
  try { return (await (await fetch(url, { cache: "no-store", ...init })).json()) as Answer } catch { return { ok: false, reason: "away", away: "silent" } }
}
export const press = (lang: string, body: object) => call(at(lang), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })

/** The chosen areas with the engine's word on each; while one of them loads and the screen is looked at — asked again every two seconds, and
 *  never otherwise. `null` — not known yet. */
export function useMine(lang: string) {
  const [mine, setMine] = useState<Area[] | null>(null)
  const [away, setAway] = useState<Away>(null)
  const refresh = useCallback(async () => {
    const r = await call(at(lang))
    setAway(r.away ?? null)
    setMine((was) => r.areas ?? was ?? [])
  }, [lang])
  useEffect(() => { void refresh() }, [refresh])
  const loading = Boolean(mine?.some((a) => a.state === "loading"))
  useEffect(() => {
    if (!loading) return
    const t = setInterval(() => { if (document.visibilityState === "visible") void refresh() }, 2000)
    return () => clearInterval(t)
  }, [loading, refresh])
  return { mine, away, refresh }
}

export type Search = { found: Area[] | null; busy: boolean; away: Away }
const NOTHING: Search = { found: null, busy: false, away: null }

/** A search: the areas come at once with the weight of the first; the weights of the others — one by one after it, so the choice is by weight.
 *  A newer search or a cleared field drops the one before. */
export function useSearch(lang: string) {
  const [search, setSearch] = useState<Search>(NOTHING)
  const turn = useRef(0)
  const stop = useCallback(() => { turn.current++; setSearch(NOTHING) }, [])
  const run = useCallback(async (query: Record<string, string>) => {
    const my = ++turn.current
    setSearch({ found: null, busy: true, away: null })
    const r = await call(`${at(lang)}?${new URLSearchParams(query)}`)
    if (my !== turn.current) return
    const via = "lat" in query ? "point" as const : "words" as const
    const found = (r.found ?? []).map((a) => ({ ...a, via }))
    setSearch({ found, busy: false, away: r.reason === "away" || r.ok === false ? r.away ?? "silent" : null })
    for (const a of found) {
      if (a.bytes !== null) continue
      const s = await call(`${at(lang)}?${new URLSearchParams({ area: a.id })}`)
      if (my !== turn.current) return
      const bytes = s.found?.find((x) => x.id === a.id)?.bytes ?? null
      if (bytes !== null) setSearch((v) => ({ ...v, found: v.found?.map((x) => (x.id === a.id ? { ...x, bytes } : x)) ?? null }))
    }
  }, [lang])
  return { search, run, stop }
}
