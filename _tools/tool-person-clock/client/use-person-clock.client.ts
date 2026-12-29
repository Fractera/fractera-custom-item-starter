"use client"
// @local — the behaviour of the tool `tool-person-clock` (core step 1036-4): it asks the door whose hour it is and what the clocks of the world show, runs on from the server's moment, carries the press. Every look of the clock
// — the home, the settings — calls this hook. When the person comes back to the window the door is asked again: a counter of the browser stands still while a phone sleeps.
import { useRouter } from "next/navigation"
import { startTransition, useCallback, useEffect, useRef, useState } from "react"
import { askDoor } from "@/lib/early-door.mjs"
import { momentOf, offShown } from "../types/face.mjs"
import type { Change, Clock, Wall, World, Wrong } from "../types/person-clock"

export type Seen = Clock & { came: number }
/** What the phone showed when they said yes to another hour: both are asked about once more. */
export type Twice = { phone: Wall; shown: Wall }

/** The window's own memory: the way back to this screen shows the clock at once. */
let last: Seen | null = null
const KEPT = "tg-clock"
/** What stood here last time — the question, the thin line, nothing — and never an hour: the place is held before the answer comes. The inline script runs before the first paint. */
export const CLOCK_PLACE = `try{var p=localStorage.getItem("${KEPT}");if(p)document.documentElement.dataset.tgClock=p}catch(e){}`
const placeOf = (c: Clock) => (c.ask ? "ask" : c.today ? "line" : "none")
function hold(c: Clock) {
  document.documentElement.dataset.tgClock = placeOf(c)
  try { localStorage.setItem(KEPT, placeOf(c)) } catch { /* no storage */ }
}

const aheadOf = (seen: Seen) => Date.now() - momentOf(seen, performance.now())
/** What the device in their hand says of itself: the zone it names and how far the hour it SHOWS stands from Greenwich. */
function deviceSays(seen: Seen) {
  // @person — the phone they hold: its own zone and its own hour, to lay beside the server's
  return { tz: Intl.DateTimeFormat().resolvedOptions().timeZone, off: offShown(-new Date().getTimezoneOffset(), aheadOf(seen)) }
}
const post = <T,>(door: string, body: object) =>
  fetch(door, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then((r) => r.json() as Promise<T & { ok: boolean }>).catch(() => null)

/** The moment of the server, running: it turns at the edge of that clock's own second. */
export function useMoment(seen: Seen) {
  const [now, setNow] = useState(() => momentOf(seen, performance.now()))
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>
    const tick = () => {
      const ms = momentOf(seen, performance.now())
      setNow(ms)
      t = setTimeout(tick, 1000 - (ms % 1000) + 4)
    }
    tick()
    return () => clearTimeout(t)
  }, [seen])
  return now
}

export function usePersonClock(door: string) {
  const [seen, setSeen] = useState<Seen | null>(() => last)
  const [silent, setSilent] = useState(false)
  const [world, setWorld] = useState<World | null>(null)
  const [wrong, setWrong] = useState<Wrong | null>(null)
  const [chosen, setChosen] = useState<Wall | null>(null)
  const [twice, setTwice] = useState<Twice | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  /** What would follow the clock they took, while it is asked — «wait»; what followed the one they confirmed. Null — nothing to say: the first clock, or the same one. */
  const [then, setThen] = useState<Change | "wait" | null>(null)
  const [done, setDone] = useState<Change | null>(null)
  const live = useRef(true), asked = useRef<string | null>(null), router = useRouter()

  const readWorld = useCallback(async (c: Seen, fresh = true) => {
    const d = deviceSays(c)
    const w = await askDoor<World & { ok: boolean }>(`${door}?list=1&phone=${encodeURIComponent(d.tz)}&off=${d.off}`, { fresh }).catch(() => null)
    if (live.current && w?.ok && w.body.ok) startTransition(() => setWorld({ here: w.body.here, rows: w.body.rows }))
  }, [door])

  const read = useCallback(async (fresh: boolean) => {
    const r = await askDoor<Clock & { ok: boolean }>(door, { fresh }).catch(() => null)
    if (!live.current) return
    if (!r?.ok || !r.body.ok) { if (!last) setSilent(true); return } // silent this minute: what stood there stands
    const c: Seen = { ...r.body, came: r.came }
    last = c
    hold(c)
    startTransition(() => setSeen(c))
    if (!c.ask) return
    void readWorld(c, fresh)
    // two moments a minute apart are worth a question; whether they have parted at all is said by the door
    const ahead = aheadOf(c)
    const w = Math.abs(ahead) < 60_000 ? null : (await post<{ wrong: Wrong | null }>(door, { do: "compare", ahead: Math.round(ahead) }))?.wrong ?? null
    // an hour set by hand is no fault of the phone's clock: it is the hour they live by, and the list will find it
    if (live.current) setWrong(w?.whose !== "server" && offShown(0, ahead) !== 0 ? null : w)
  }, [door, readWorld])

  useEffect(() => {
    live.current = true
    void read(false)
    const again = () => void read(true), back = () => { if (document.visibilityState === "visible") again() }
    window.addEventListener("tg-refresh", again)
    document.addEventListener("visibilitychange", back)
    return () => { live.current = false; window.removeEventListener("tg-refresh", again); document.removeEventListener("visibilitychange", back) }
  }, [read])

  /** «Да, совпадает» about that wall; `sure` — the answer to the second question. */
  const confirm = async (wall: Wall, sure = false) => {
    if (!seen || busy) return
    setBusy(wall.tz)
    setFailed(false)
    const r = await post<{ kept?: Wall; change?: Change | null; ask?: Twice }>(door, { do: "confirm", tz: wall.tz, chosen: chosen !== null, sure, phone: deviceSays(seen) })
    if (!live.current) return
    setBusy(null)
    if (r?.ok && r.kept) {
      last = { ...seen, ...r.kept, confirmed: true, ask: false, today: true }
      hold(last)
      setSeen(last)
      setDone(r.change ?? null)
      drop()
      setWorld(null)
      window.dispatchEvent(new Event("tg-refresh")) // which day is today depends on this clock: the neighbours ask again
      router.refresh() // and what the server drew by the former wall is drawn anew
    } else if (r?.ok && r.ask) setTwice(r.ask)
    else setFailed(true)
  }
  /** Nothing is taken from the list any more. */
  const drop = () => { asked.current = null; setChosen(null); setThen(null); setTwice(null) }
  const choose = (wall: Wall) => {
    setChosen(wall)
    setFailed(false)
    setDone(null)
    if (!seen?.confirmed) return
    asked.current = wall.tz
    setThen("wait")
    void askDoor<{ ok: boolean; change: Change | null }>(`${door}?then=${encodeURIComponent(wall.tz)}`, { fresh: true }).catch(() => null)
      .then((r) => { if (live.current && asked.current === wall.tz) setThen(r?.ok && r.body.ok ? r.body.change : null) })
  }

  return { seen, silent, world, wrong, chosen, twice, busy, failed, then, done, confirm, choose, askWorld: () => { if (seen && !world) void readWorld(seen) } }
}
