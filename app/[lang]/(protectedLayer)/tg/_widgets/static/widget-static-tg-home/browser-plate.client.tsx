"use client"
// @local — the plate of the browser under «Сегодня» (core step 1012-2; the screens 25, 26, 27 agreed in Telegram 4571–4577, 4664): it is off — «Включить»
// turns it on right here; it is unavailable while matters wait for it — «Помочь»; all is well or no such element on this node — nothing stands here.
// 🔒 The Mini App pays for the browser with this file alone (Telegram 4630): its screens live in the branch `browser/` and load when opened.
import { MousePointer2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { startTransition, useCallback, useEffect, useState } from "react"
import Link from "@/components/tg/tg-link.client"
import { TgPlate } from "@/components/tg/tg-plate"
import { Button, buttonVariants } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { press, readBrowser } from "@/lib/browser/door.client"
import { type BrowserState, plateOf, type Reason, reasonOf } from "@/lib/browser/face"
import type { Plural } from "../../../_libs/words"
import { fill, plural } from "../../../_libs/words"
import { cn } from "@/lib/utils"

export type PlateUi = { off: string; offText: string; on: string; turning: string; broken: string; brokenText: string; help: string; stand: Plural; why: Record<Reason, string>; stale: string; failed: string }
const KEPT = "tg-browser-plate" // the last answer: the plate stands from the first frame of the next opening, nothing jumps

export function BrowserPlate({ lang, ui }: { lang: string; ui: PlateUi }) {
  const [state, setState] = useState<BrowserState | null>(null)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState("")
  const router = useRouter()
  const take = useCallback((s: BrowserState | null) => {
    if (!s) return
    startTransition(() => setState(s))
    try { localStorage.setItem(KEPT, JSON.stringify(s)) } catch { /* no storage */ }
  }, [])
  useEffect(() => {
    try { const had = JSON.parse(localStorage.getItem(KEPT) ?? "null") as BrowserState | null; if (had) setState(had) } catch { /* none */ }
    void readBrowser(lang).then(take)
    const again = () => void readBrowser(lang, true).then(take)
    window.addEventListener("tg-refresh", again)
    return () => window.removeEventListener("tg-refresh", again)
  }, [lang, take])

  const plate = plateOf(state)
  if (!plate || !state) return null
  const on = async () => {
    setBusy(true)
    setNote("")
    const r = await press(lang, { do: "on" })
    if (r.state) take(r.state)
    setBusy(false)
    if (r.ok) return
    if (r.error === "not_ready") router.push(`/${lang}/browser?connect=1`)
    else setNote(r.error === "stale" || r.error === "no-data" ? ui.stale : ui.failed)
  }
  const n = state.jobsWaiting ?? 0
  const words = plate === "off" ? { title: ui.off, text: ui.offText } : { title: ui.broken, text: fill(ui.brokenText, { why: ui.why[reasonOf(state) ?? "chrome_closed"], n: plural(ui.stand, n, lang) }) }
  return (
    <TgPlate alert={Boolean(note)} data-block="tg-browser-plate" data-plate={plate} href={`/${lang}/browser`} mark={plate === "broken" ? "!" : null} sign={<MousePointer2 aria-hidden className="size-5 fill-current" />} text={note || words.text} title={words.title}>
      {plate === "off"
        ? <Button aria-busy={busy} className="h-9 rounded-[9px] px-3 font-semibold text-[length:var(--fs-small)] disabled:opacity-100" disabled={busy} onClick={() => void on()} size="sm" type="button">{busy ? <><Spinner aria-hidden />{ui.turning}</> : ui.on}</Button>
        : <Link className={cn(buttonVariants({ size: "sm" }), "h-9 rounded-[9px] px-3 font-semibold text-[length:var(--fs-small)]")} href={`/${lang}/browser/connect`}>{ui.help}</Link>}
    </TgPlate>
  )
}
