"use client"
// @local — the state of the box for a screen of the branch «mail» (core step 1015): read at the opening, again when the person comes back to it — from the secure window, from Google's page, from another
// chat — and after a press. Never on a timer of its own.
import { useCallback, useEffect, useState } from "react"
import { readMail } from "@/lib/mail/door.client"
import type { MailState } from "@/lib/mail/face"

export type Read = MailState | null | "wait"

export function useMail(lang: string) {
  const [state, setState] = useState<Read>("wait")
  const load = useCallback(async (fresh = true) => { const s = await readMail(lang, fresh); setState(s); return s }, [lang])
  useEffect(() => {
    void load(false)
    const seen = () => { if (document.visibilityState === "visible") void load() }
    // back from the core's form: a page a WebView restores from its cache asks again
    const back = (e: PageTransitionEvent) => { if (e.persisted) void load() }
    document.addEventListener("visibilitychange", seen)
    window.addEventListener("pageshow", back)
    return () => { document.removeEventListener("visibilitychange", seen); window.removeEventListener("pageshow", back) }
  }, [load])
  return { state, setState, load }
}
