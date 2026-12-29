"use client"
// @local — the row «Браузер» of «Настройки» (core step 1012; Roma, 2026-12-26, Telegram 4793: «где вообще управление браузером», 4795: «настройки браузера должны жить внутри кнопки настройки»): the one door to its screens that never
// goes away. The orange plate of the home stands only while something is to be pressed. No such element on this node — no row. Bound to this widget.
import { MousePointer2 } from "lucide-react"
import { useEffect, useState } from "react"
import { TgRowView } from "@/components/tg/tg-row"
import { agoOf } from "@/lib/browser/ago.mjs"
import { readBrowser } from "@/lib/browser/door.client"
import { type BrowserState, type Reason, reasonOf } from "@/lib/browser/face"
import { useClock } from "@/lib/clock.client"
import { fill } from "../../../_libs/words"

export type BrowserRowUi = { title: string; hint: string; works: string; off: string; why: Record<Reason, string> }

export function TgBrowserRow({ lang, ui }: { lang: string; ui: BrowserRowUi }) {
  useClock() // its hours are drawn again when the clock is changed
  const [state, setState] = useState<BrowserState | null>(null)
  useEffect(() => {
    let gone = false
    void readBrowser(lang).then((s) => { if (!gone) setState(s) })
    return () => { gone = true }
  }, [lang])
  if (state?.here === false) return null
  // silent, or being looked at this minute: the row still opens its screens
  const why = state ? reasonOf(state) : null
  const hint = !state ? ui.hint : why ? (state.allowed || why !== "forbidden" ? ui.why[why] : ui.off) : state.ready === "yes" && !state.stale && state.checkedAt ? fill(ui.works, { ago: agoOf(state.checkedAt, { lang }) }) : ui.hint
  return <TgRowView divided hint={hint} href={`/${lang}/browser`} media={<MousePointer2 aria-hidden className="size-[18px] fill-current" />} title={ui.title} tone="orange" />
}
