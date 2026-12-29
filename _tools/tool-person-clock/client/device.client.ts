"use client"
// @local — the device in their hand, of the tool `tool-person-clock` (core steps 1036-4, 1036-6): what it says of itself, and the clock's door as every screen of a window asks it. A device that has come from elsewhere tells the door
// so, and the answer to that is the clock they draw; when that is — `types/arrival.mjs`. `PhoneArrival` stands in the layouts, so the mail and the browser notice a flight as the home does.
import { useEffect } from "react"
import { askDoor } from "@/lib/early-door.mjs"
import { arrivals } from "../types/arrival.mjs"
import { momentOf, offShown } from "../types/face.mjs"
import type { Clock } from "../types/person-clock"

export type Seen = Clock & { came: number }
type Answer = { ok: boolean; body: Clock & { ok: boolean }; came: number }

/** What this device said of itself at its last opening here, and the place the door took it for. */
export const SAID = "tg-clock-device"

/** How far the device's moment runs before the server's, ms. */
export const aheadOf = (seen: { at: number; came: number }) => Date.now() - momentOf(seen, performance.now())
/** What the device in their hand says of itself: the zone it names and how far the hour it SHOWS stands from Greenwich; `own` — how far the hour of that zone does. */
export function deviceSays(seen: { at: number; came: number }) {
  // @person — the phone they hold: its own zone and its own hour, to lay beside the server's
  const own = -new Date().getTimezoneOffset()
  return { tz: Intl.DateTimeFormat().resolvedOptions().timeZone, off: offShown(own, aheadOf(seen)), own }
}
export const post = <T,>(door: string, body: object) =>
  fetch(door, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then((r) => r.json() as Promise<T & { ok: boolean }>).catch(() => null)

const clocks = new Map<string, (fresh: boolean) => Promise<Answer>>()
/** The clock as the door says it to this very device. */
export function askClock(door: string, fresh: boolean): Promise<Answer> {
  let clock = clocks.get(door)
  if (!clock) {
    clock = arrivals<Answer>({
      ask: (now) => askDoor<Clock & { ok: boolean }>(door, { fresh: now }),
      device: (r) => (r.ok && r.body.ok ? deviceSays({ at: r.body.at, came: r.came }) : null),
      tell: async (body) => {
        const r = await post<Clock & { place: string | null }>(door, { do: "here", ...body })
        return r?.ok ? { place: r.place, answer: { ok: true, body: r, came: performance.now() } } : null
      },
      read: () => { try { return localStorage.getItem(SAID) } catch { return null } },
      write: (text) => { try { localStorage.setItem(SAID, text) } catch { /* no storage */ } },
    })
    clocks.set(door, clock)
  }
  return clock(fresh)
}

/** Draws nothing: at the opening of a page, and when the person comes back to it, their device is asked whether it has come from elsewhere. */
export function PhoneArrival({ door }: { door: string }) {
  useEffect(() => {
    const ask = (fresh: boolean) => void askClock(door, fresh).catch(() => { /* silent this minute: it is asked at the next opening */ })
    const back = () => { if (!document.hidden) ask(true) }
    ask(false)
    document.addEventListener("visibilitychange", back)
    return () => document.removeEventListener("visibilitychange", back)
  }, [door])
  return null
}
