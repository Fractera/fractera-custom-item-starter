"use client"
// @local — what a face of «План» reads of its matter (core step 1006-4): asked once the needle RESTS on it, so a day run through by a finger asks for
// nothing on its way; kept while the window is open — shown at once the next time and read again behind it. Bound to this widget.
import { useEffect, useRef, useState } from "react"

const REST = 250

/** `key` — what is read, null — nothing; `ask` → the thing, or null when it was not read; `once` — what does not change is not read twice. */
export function useRested<T>(store: Map<string, T>, key: string | null, ask: () => Promise<T | null>, once = false): { value: T | null; failed: boolean } {
  const [, redraw] = useState(0)
  const [failed, setFailed] = useState<string | null>(null)
  const how = useRef(ask)
  useEffect(() => { how.current = ask })
  useEffect(() => {
    if (!key || (once && store.has(key))) return
    let live = true
    const timer = setTimeout(() => {
      void how.current().catch(() => null).then((v) => {
        if (v) store.set(key, v)
        if (!live) return
        setFailed(v ? null : key)
        redraw((n) => n + 1)
      })
    }, REST)
    return () => { live = false; clearTimeout(timer) }
  }, [store, key, once])
  return { value: key ? store.get(key) ?? null : null, failed: Boolean(key) && failed === key }
}
