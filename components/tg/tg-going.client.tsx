"use client"
// @part tg-going — the frame around the screens of the Mini App and of the studio: from the press on a link until the new screen is here its outline
// stands in place of the old one (core step 1013-4; Roma, 25 Dec 2026, Telegram 4630: «скелетрон ещё лучше»). Why not `loading.tsx` — lib/tg-going.mjs.
import { usePathname } from "next/navigation"
import { type ReactNode, useEffect, useState } from "react"
import { TgScreenWait } from "@/components/tg/tg-screen-wait"
import { GIVE_UP_MS, onGoing, SOON_MS } from "@/lib/tg-going.mjs"

export function TgGoing({ children }: { children: ReactNode }) {
  const path = usePathname()
  const [from, setFrom] = useState<string | null>(null)
  const wait = from !== null && from === path
  useEffect(() => {
    let soon = 0, end = 0
    const off = onGoing(() => {
      window.clearTimeout(soon)
      window.clearTimeout(end)
      soon = window.setTimeout(() => { setFrom(path); window.scrollTo({ top: 0, behavior: "instant" }) }, SOON_MS)
      end = window.setTimeout(() => setFrom(null), GIVE_UP_MS)
    })
    return () => { off(); window.clearTimeout(soon); window.clearTimeout(end); setFrom(null) }
  }, [path])
  return (
    <>
      {wait ? <TgScreenWait /> : null}
      <div className={wait ? "hidden" : "contents"} data-block="tg-going">{children}</div>
    </>
  )
}
