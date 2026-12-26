"use client"
// @local — «Ждут вас» of the home (core step 1015, the agreed screens 1 and 2; Roma, 2026-12-26, Telegram 4761, 4768): one place for whatever waits for the person — the questions about their matters and the letters somebody waits an
// answer to — with their number and one sentence of who and what. The whole plate opens the feed. Nobody waits — nothing stands here. Bound to the home, under the browser's plate and apart from it.
import { Bell } from "lucide-react"
import { startTransition, useEffect, useState } from "react"
import { TgPlate } from "@/components/tg/tg-plate"
import { askWaits, lastWaits } from "@/lib/waits/door.client"
import { countOf, lineOf, sumOf, type WaitSum, type WaitWords } from "@/lib/waits/face"

export type WaitsPlateUi = WaitWords & { title: string }
/** 🔒 Numbers only: this storage is one for the whole site of the element, its public pages too. The names come with the door's answer; the plate itself stands from the first frame and nothing jumps. */
const KEPT = "tg-waits"
const keep = (s: WaitSum) => { try { if (countOf(s)) localStorage.setItem(KEPT, JSON.stringify([s.matters, s.letters, s.people, s.act])); else localStorage.removeItem(KEPT) } catch { /* no storage */ } }
function kept(): WaitSum | null {
  try {
    const [matters, letters, people, act] = JSON.parse(localStorage.getItem(KEPT) ?? "[]") as [number, number, number, boolean]
    return [matters, letters, people].every(Number.isInteger) ? { matters, matter: null, letters, people, act: act === true, who: [] } : null
  } catch { return null }
}

export function WaitsPlate({ lang, ui }: { lang: string; ui: WaitsPlateUi }) {
  const [sum, setSum] = useState<WaitSum | null>(() => { const w = lastWaits(); return w ? sumOf(w) : null })
  useEffect(() => {
    let gone = false, had = lastWaits() ? null : kept()
    if (had) setSum(had)
    const read = async (fresh: boolean) => {
      const w = await askWaits(lang, fresh)
      if (gone || !w) return
      const now = sumOf(w, had)
      had = now
      keep(now)
      startTransition(() => setSum(now))
    }
    void read(lastWaits() !== null) // back from the feed or from a letter: what was decided there is gone from here
    const again = () => void read(true), back = () => { if (document.visibilityState === "visible") again() }
    window.addEventListener("tg-refresh", again)
    document.addEventListener("visibilitychange", back)
    return () => { gone = true; window.removeEventListener("tg-refresh", again); document.removeEventListener("visibilitychange", back) }
  }, [lang])
  const n = countOf(sum)
  if (!sum || !n) return null
  return <TgPlate data-block="tg-waits-plate" data-waits={String(n)} href={`/${lang}/tg/waits`} mark={n > 99 ? "99+" : String(n)} sign={<Bell aria-hidden className="size-5" />} text={lineOf(sum, lang, ui)} title={ui.title} />
}
