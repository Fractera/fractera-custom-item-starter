"use client"
// @local — the card of the browser under «Сегодня» (core step 1012-2, the screens 25–27 agreed in Telegram 4571–4577, 4664; 1015, the drawing agreed in 4888, 4907): it is off — «Включить» turns it on right here; the last answer is old — it
// is asked again by itself, «Проверяю браузер…» in an orange frame that breathes; it answered — white and thin, with the hour of the answer; it did not — orange with the exact reason, matters waiting or not.
// 🔒 White means «it answered just now» and nothing else (Roma, 2026-12-26, Telegram 4868: «Дай гарантию что если я вижу белую кнопку то браузер действительно подключён работает»).
// 🔒 The Mini App pays for the browser with this file alone (Telegram 4630): its screens live in the branch `browser/` and load when opened.
import { MousePointer2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { ChatSmallView } from "@/_tools/chat/client/chat-small.client"
import Link from "@/components/tg/tg-link.client"
import { TgPlate } from "@/components/tg/tg-plate"
import { Button, buttonVariants } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { agoOf } from "@/lib/browser/ago.mjs"
import { press } from "@/lib/browser/door.client"
import { cardOf, curable, type Reason, reasonOf } from "@/lib/browser/face"
import { useFreshBrowser } from "@/lib/browser/fresh.client"
import { smallCard } from "@/lib/chat/small-card.mjs"
import type { Plural } from "../../../_libs/words"
import { fill, plural } from "../../../_libs/words"
import { cn } from "@/lib/utils"

export type PlateUi = { off: string; offText: string; on: string; turning: string; broken: string; choose: string; help: string; stand: Plural; why: Record<Reason, string>; silent: string; stale: string; failed: string; works: string; checked: string; checking: string; checkingText: string }

const KEY = "h-9 rounded-[9px] px-3 font-semibold text-[length:var(--fs-small)]"

export function BrowserPlate({ lang, ui }: { lang: string; ui: PlateUi }) {
  const { state, look, now, took } = useFreshBrowser(lang)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState("")
  const router = useRouter()

  const card = cardOf(state, look)
  if (!card || !state) return null
  const href = `/${lang}/browser`
  if (card === "works" || card === "checking") {
    const checking = card === "checking", name = state.browser?.name
    const line = checking ? ui.checkingText : [state.checkedAt ? fill(ui.checked, { ago: agoOf(state.checkedAt, { lang, now }) }) : null, name].filter(Boolean).join(" · ")
    return (
      <div aria-busy={checking} aria-live="polite" className="-mt-3.5 relative" data-block="tg-browser-thin" data-card={card}>
        <ChatSmallView small={smallCard({ title: checking ? ui.checking : ui.works, line, sign: checking ? "⏳" : "🌐", href })} />
        {checking ? <span aria-hidden className="pointer-events-none absolute inset-0 animate-[frame-breathe_2s_ease-in-out_infinite] rounded-xl border-(--tg-tile-orange) border-2 ring-(--tg-tile-orange)/25 ring-4 motion-reduce:animate-none" data-block="tg-browser-frame" /> : null}
      </div>
    )
  }
  const on = async () => {
    setBusy(true)
    setNote("")
    const r = await press(lang, { do: "on" })
    if (r.state) took(r.state)
    setBusy(false)
    if (r.ok) return
    if (r.error === "not_ready") router.push(`${href}?connect=1`)
    else setNote(r.error === "stale" || r.error === "no-data" ? ui.stale : ui.failed)
  }
  const why = look === "silent" ? null : reasonOf(state), n = state.jobsWaiting ?? 0
  const reason = why ? ui.why[why] : ui.silent
  const words = card === "off" ? { title: ui.off, text: ui.offText } : { title: why === "choose" ? ui.choose : ui.broken, text: n ? `${reason}, ${plural(ui.stand, n, lang)}` : reason }
  return (
    <TgPlate alert={Boolean(note)} data-block="tg-browser-plate" data-plate={card} href={href} mark={card === "broken" ? "!" : null} sign={<MousePointer2 aria-hidden className="size-5 fill-current" />} text={note || words.text} title={words.title}>
      {card === "off"
        ? <Button aria-busy={busy} className={cn(KEY, "disabled:opacity-100")} disabled={busy} onClick={() => void on()} size="sm" type="button">{busy ? <><Spinner aria-hidden />{ui.turning}</> : ui.on}</Button>
        : curable(why) ? <Link className={cn(buttonVariants({ size: "sm" }), KEY)} href={`${href}/connect`}>{ui.help}</Link> : null}
    </TgPlate>
  )
}
