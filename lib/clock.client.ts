"use client"
// @local — the clock of a window in React (core step 1036-5): `useClock()` for a component, `ClockKeeper` for the layouts. What the clock says and why nobody asks the device — `clock-window.mjs`.
import { useEffect, useSyncExternalStore } from "react"
import { beginClock, onClock, tellClock, theClock, type Told } from "./clock-window.mjs"
import { askDoor } from "./early-door.mjs"

/** The clock this element's person lives by; the component is drawn again when it is changed or this device proves to run wrong. */
export const useClock = () => useSyncExternalStore(onClock, theClock, theClock)

/** Keeps the window's clock true: the door is asked at the opening, when the person comes back and after a press. `told` — what the page was drawn with. */
export function ClockKeeper({ door, told }: { door: string; told: Told }) {
  beginClock(told)
  useEffect(() => {
    let live = true
    const ask = (fresh: boolean) => void askDoor<Told & { ok: boolean; at: number }>(door, { fresh })
      .then((r) => { if (live && r.ok && r.body.ok && r.body.turns) tellClock(r.body, { at: r.body.at, came: r.came }) }, () => { /* silent this minute: the wall stands as it was told */ })
    const again = () => ask(true), back = () => { if (!document.hidden) again() }
    ask(false)
    window.addEventListener("tg-refresh", again)
    document.addEventListener("visibilitychange", back)
    return () => { live = false; window.removeEventListener("tg-refresh", again); document.removeEventListener("visibilitychange", back) }
  }, [door])
  return null
}
