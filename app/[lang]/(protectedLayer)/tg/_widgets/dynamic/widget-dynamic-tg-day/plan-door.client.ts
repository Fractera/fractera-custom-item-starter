"use client"
// @local — the talk of a day in the window (core step 1011-11): read at the opening, after every word and press, and again while the planner thinks — never on a timer of its own: the last answer that
// says «nothing is thought over» ends the reading. Its door — tg/api/plan. Bound to this widget.

import { useCallback, useEffect, useRef, useState } from "react"
import type { StoredMessage } from "../../../_components/tg-chat-message"
import { currentPoint } from "../../../_components/tg-location.client"

export type PlanPoint = { lat: number; lon: number; name?: string; address?: string }
export type PlanKey = { v: string; label: string; on?: true; show?: number; to?: string }
export type PlanShop = { i: number; name: string; address: string | null; lat: number; lon: number; m: number | null; why: { from: string; text: string; sub: string }[]; own: boolean; on: boolean }
export type PlanQuestion = { id: string; kind: string; as?: "home" | "work"; matter: { id: string; title: string }; keys: PlanKey[][]; places?: PlanShop[]; anchors?: { id: string; lat: number; lon: number; name: string | null }[]; people?: { name: string; text: string; at: number }[] }
type Read = { day: string; today: string; messages: StoredMessage[]; before: boolean; thinking: boolean; question: PlanQuestion | null; how?: { model: string; effort: string }; change?: { id: string; title: string } | null }
export type PlanAnswer = { ok: boolean; error?: string; as?: string; model?: string }

/** While they wait for the first question it is looked for often; a thought that lasts — more seldom. */
const LOOK_MS = 700
const LOOK_OFTEN_MS = 12_000
const LOOK_LATER_MS = 2_500
/** A thought is over within minutes; after this the screen stops looking — coming back to it reads the talk anyway. */
const LOOK_MAX_MS = 5 * 60_000
const kept = new Map<string, Read>()
let came = false // «they opened it» is said once for a window

/** `offer` — they came by the key «Запланировать» of an ordinary answer: it is taken up once, right at the opening. */
export function usePlanTalk(lang: string, day: string, model: string | null, change: string | null, offer: string | null = null) {
  const [, redraw] = useState(0)
  const [failed, setFailed] = useState(false)
  const since = useRef(0)
  const door = `/${lang}/tg/api/plan`
  const read = useCallback(async () => {
    const r = await fetch(`${door}?${new URLSearchParams({ day, ...(document.hidden ? {} : { seen: "1" }), ...(model ? { model } : {}), ...(change ? { change } : {}) })}`, { cache: "no-store" }).then((x) => x.json() as Promise<Read & { ok: boolean }>).catch(() => null)
    if (r?.ok) {
      const had = kept.get(day), first = r.messages[0]?.metadata?.at ?? 0
      // what was opened above stays while the newest page is read again
      const older = had?.messages.filter((m) => !m.metadata?.matter && (m.metadata?.at ?? 0) < first && !r.messages.some((x) => x.id === m.id)) ?? []
      kept.set(day, { ...r, messages: [...(r.before ? older : []), ...r.messages], before: r.before && older.length ? had?.before ?? false : r.before })
    }
    setFailed(!r?.ok)
    redraw((n) => n + 1)
    return r?.ok ? r : null
  }, [door, day, model, change])
  const post = useCallback(async (body: object): Promise<PlanAnswer> =>
    fetch(door, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then((x) => x.json() as Promise<PlanAnswer>).catch(() => ({ ok: false, error: "offline" })), [door])

  useEffect(() => {
    void read()
    if (!came) {
      came = true
      if (offer) void post({ do: "offer", offer }).then(() => void read()) // never behind the phone's point: it may take seconds
      // the phone's point is taken only when it is allowed already: nobody is asked for it here
      void currentPoint({ silent: true }).then((p) => post({ do: "in", ...(typeof p === "string" ? {} : { point: { lat: p.lat, lon: p.lon } }) })).then((r) => { if (r.ok) void read() })
    }
    const back = () => { if (!document.hidden) void read() }
    document.addEventListener("visibilitychange", back)
    return () => document.removeEventListener("visibilitychange", back)
  }, [read, post, offer])

  const now = kept.get(day) ?? null, thinking = Boolean(now?.thinking)
  useEffect(() => {
    if (!thinking) return
    since.current = Date.now()
    let t: ReturnType<typeof setTimeout>, over = false
    const look = async () => { const lasts = Date.now() - since.current; if (over || lasts > LOOK_MAX_MS) return; if (!document.hidden) await read(); if (!over) t = setTimeout(look, lasts < LOOK_OFTEN_MS ? LOOK_MS : LOOK_LATER_MS) }
    t = setTimeout(look, LOOK_MS)
    return () => { over = true; clearTimeout(t) }
  }, [thinking, read])

  const earlier = useCallback(async () => {
    const had = kept.get(day), first = had?.messages.find((m) => !m.metadata?.matter || m.metadata?.ask)
    if (!had || !first) return
    const r = await fetch(`${door}?${new URLSearchParams({ day, before: first.id })}`, { cache: "no-store" }).then((x) => x.json() as Promise<Read & { ok: boolean }>).catch(() => null)
    if (r?.ok) { kept.set(day, { ...had, messages: [...r.messages, ...had.messages], before: r.before }); redraw((n) => n + 1) }
  }, [door, day])
  return { talk: now, failed: failed && !now, read, post, earlier }
}
