"use client"
// @local — the Mini App's own place at every opening (node steps 917, 918), mounted by the /tg layout beside the shared Telegram bridge
// (`components/tg/tg-bridge.client.tsx`, core step 950-4): the bridge serves the design studio too, the place belongs only to the Mini App.
// 917 (Roma's choice of «где я был», 4043): in the mode «open» every opening keeps where the person is — silently, only when they already
// allowed this bot their location; the default «press» keeps nothing here. 918 (Roma 4088): while a reminder by place waits, every
// opening takes the same silent point for the circles only (`check`, never kept) — the door fires what this place holds. Renders nothing.

import { useEffect } from "react"

export function TgPlace({ home }: { home: string }) {
  useEffect(() => {
    const lang = home.split("/")[1] ?? "en"
    let live = true
    fetch(`/${lang}/tg/api/place`, { cache: "no-store" })
      .then((r) => r.json())
      .then(async (j: { ok?: boolean; mode?: string; near?: number }) => {
        if (!live || !j.ok) return
        const keep = j.mode === "open"
        if (!keep && !(Number(j.near) > 0)) return
        const { currentPoint, keepPoint } = await import("./tg-location.client")
        const p = await currentPoint({ silent: true })
        if (live && typeof p !== "string") await keepPoint(lang, p, { kind: keep ? "point" : "check" })
      })
      .catch(() => null)
    return () => { live = false }
  }, [home])
  return null
}
