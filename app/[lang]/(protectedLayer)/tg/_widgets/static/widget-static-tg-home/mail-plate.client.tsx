"use client"
// @local — the plate of the mail on the home (core step 1015; Roma, 2026-12-26, Telegram 4853: «где у меня уведомление что почта не подключена?»; the drawing agreed in 4860): it is not connected — the way to connect it; Google does not take its
// password any more — the way to a new one; connected today — one thin line in its place, as the browser's; all is well longer than that, the person turned it off, or no such element on this node — nothing. Bound to the home.
import { Mail } from "lucide-react"
import { startTransition, useEffect, useState } from "react"
import { ChatSmallView } from "@/_tools/chat/client/chat-small.client"
import { TgPlate } from "@/components/tg/tg-plate"
import { smallCard } from "@/lib/chat/small-card.mjs"
import { readMail } from "@/lib/mail/door.client"
import { mailPlate, type MailPlate } from "@/lib/mail/face"

export type MailPlateUi = { none: string; noneText: string; lost: string; lostText: string; works: string }
/** 🔒 Which plate stands and nothing else: this storage is one for the whole site of the element. The plate stands from the first frame, nothing jumps. */
const KEPT = "tg-mail-plate"

export function MailPlateView({ lang, ui }: { lang: string; ui: MailPlateUi }) {
  const [plate, setPlate] = useState<MailPlate | null>(null)
  useEffect(() => {
    let gone = false
    try { const had = localStorage.getItem(KEPT); if (had === "connect" || had === "password") setPlate({ kind: had }) } catch { /* none */ }
    const read = async (fresh: boolean) => {
      const s = await readMail(lang, fresh)
      if (gone || !s) return // silent this minute: what stood there stands
      const next = mailPlate(s)
      startTransition(() => setPlate(next))
      try { if (next && next.kind !== "works") localStorage.setItem(KEPT, next.kind); else localStorage.removeItem(KEPT) } catch { /* no storage */ }
    }
    void read(false)
    const again = () => void read(true), back = () => { if (document.visibilityState === "visible") again() }
    window.addEventListener("tg-refresh", again)
    document.addEventListener("visibilitychange", back)
    return () => { gone = true; window.removeEventListener("tg-refresh", again); document.removeEventListener("visibilitychange", back) }
  }, [lang])
  if (!plate) return null
  if (plate.kind === "works") return <div className="-mt-3.5" data-block="tg-mail-thin"><ChatSmallView small={smallCard({ title: ui.works, line: plate.address ?? "", sign: "✉️", href: `/${lang}/mail` })} /></div>
  const lost = plate.kind === "password"
  return <TgPlate data-block="tg-mail-plate" data-plate={plate.kind} href={`/${lang}/mail/connect`} mark={lost ? "!" : null} sign={<Mail aria-hidden className="size-5" />} text={lost ? ui.lostText : ui.noneText} title={lost ? ui.lost : ui.none} />
}
