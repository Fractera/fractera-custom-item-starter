"use client"
// The browser's state with a fresh check behind it (core step 1015; Roma, 2026-12-26, Telegram 4868: «Дай гарантию что если я вижу белую кнопку то браузер действительно подключён», 4873, 4888). ✗ The home said «works» by a
// check two hours old, the Claude account had changed since. An answer older than ten minutes, or made under another account, is worth nothing: whoever shows it asks for a new one.
// 🔒 A check is a run of a model in «Браузер»: it is asked when the screen opens, when the person comes back to it, refreshes it or presses — never by a clock. «Браузер» itself keeps one check at a time, and one a minute.
import { startTransition, useCallback, useEffect, useRef, useState } from "react"
import { useClock } from "../clock.client"
import { theClock } from "../clock-window.mjs"
import { checkBrowser, readBrowser } from "./door.client"
import { type BrowserState, type Look, needsCheck } from "./face"

const KEPT = "tg-browser-plate" // the last answer: the card stands from the first frame of the next opening, nothing jumps

export function useFreshBrowser(lang: string) {
  useClock() // its hours are drawn again when the clock is changed
  const [state, setState] = useState<BrowserState | null>(null), [look, setLook] = useState<Look>("none")
  const [asked, setAsked] = useState(false), [now, setNow] = useState(() => theClock().now())
  const last = useRef<BrowserState | null>(null), busy = useRef(false), live = useRef(true)

  const take = useCallback((s: BrowserState) => {
    last.current = s
    startTransition(() => { setState(s); setNow(theClock().now()) })
    try { localStorage.setItem(KEPT, JSON.stringify(s)) } catch { /* no storage */ }
  }, [])
  /** What a press of the person brought: it is the newest there is. */
  const took = useCallback((s: BrowserState) => { take(s); setLook("none") }, [take])

  const ask = useCallback(async (how: { fresh?: boolean; must?: boolean } = {}) => {
    if (busy.current) return
    busy.current = true
    try {
      if (how.must) setLook("checking")
      const s = await readBrowser(lang, how.fresh)
      if (!live.current) return
      setAsked(true)
      if (s) take(s)
      const had = s ?? last.current
      if (!had?.here || !had.allowed || !(how.must || needsCheck(had))) return setLook("none")
      if (!s) return setLook("silent")
      setLook("checking")
      const c = await checkBrowser(lang)
      if (!live.current) return
      if (c) take(c)
      setLook(!c || (c.ready !== "no" && needsCheck(c)) ? "silent" : "none")
    } finally { busy.current = false }
  }, [lang, take])

  useEffect(() => {
    live.current = true
    try {
      const had = JSON.parse(localStorage.getItem(KEPT) ?? "null") as BrowserState | null
      if (had) { last.current = had; setState(had); if (needsCheck(had)) setLook("checking") }
    } catch { /* none */ }
    void ask()
    const again = () => void ask({ fresh: true }), back = () => { if (document.visibilityState === "visible") again() }
    window.addEventListener("tg-refresh", again)
    document.addEventListener("visibilitychange", back)
    const words = setInterval(() => setNow(theClock().now()), 30_000) // «3 минуты назад» alone: nobody is asked
    return () => { live.current = false; clearInterval(words); window.removeEventListener("tg-refresh", again); document.removeEventListener("visibilitychange", back) }
  }, [ask])
  return { state, look, asked, now, took, check: () => void ask({ fresh: true, must: true }) }
}
