"use client"
// @local — the window «Создаём ключ вместе» (core step 1015; Roma, 2026-12-26, Telegram 4888: «следующее за ним окно активации через браузер … общий для всех сценариев»): which browser must be open, who does what, and where the
// work stands. «Браузер» opens Google's page and types the name; from «create» on it looks at nothing: the key is made and copied by the person. This page never holds it.
import { Bot } from "lucide-react"
import { useCallback, useEffect, useRef, useState } from "react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Spinner } from "@/components/ui/spinner"
import { askGuide, press, readBrowser } from "@/lib/browser/door.client"
import { type BrowserState, type Guide, reasonOf } from "@/lib/browser/face"
import { cn } from "@/lib/utils"
import { fill } from "@/lib/words"
import type { ConnectWords } from "../../../_libs/connect.i18n"
import { BODY, CARD, SMALL, StepTitle } from "./steps.client"

export type Stand = "idle" | Guide["state"] | "not_ready"
const LOOK_MS = 3000

/** The run of the guide as this page sees it: begun by a press, then looked at while it goes. */
export function useGuide(lang: string) {
  const [stand, setStand] = useState<Stand>("idle"), [browser, setBrowser] = useState<BrowserState | null>(null), live = useRef(true)
  useEffect(() => { live.current = true; void readBrowser(lang).then((b) => { if (live.current) setBrowser(b) }); return () => { live.current = false } }, [lang])
  const go = useCallback(async (more: { go?: true } = {}) => {
    setStand("opening")
    const r = await press(lang, { do: "guide", what: "google_app_password", ...more })
    if (!live.current) return
    const g = r as unknown as Partial<Guide>
    setStand(r.ok && g.state && typeof g.state === "string" ? g.state : r.error === "busy" ? "opening" : r.error === "forbidden" || r.error === "not_ready" ? "not_ready" : "trouble")
  }, [lang])
  useEffect(() => {
    if (stand !== "opening") return
    const t = setInterval(() => { void askGuide(lang).then((g) => { if (live.current && g && g.state !== "opening") setStand(g.state) }) }, LOOK_MS)
    return () => clearInterval(t)
  }, [stand, lang])
  return { stand, browser, ready: browser ? !reasonOf(browser) : null, go }
}

export function WithAgent({ s, stand, browser }: { s: ConnectWords["agent"]; stand: Stand; browser: BrowserState | null }) {
  const said = stand === "idle" ? null : s.now[stand], bad = stand === "trouble" || stand === "not_offered" || stand === "not_ready"
  const name = browser?.browser?.name ? `Chrome, ${browser.browser.name}` : s.nameless
  return (
    <>
      <StepTitle>{s.title}</StepTitle>
      <Alert className="rounded-xl border-(--tg-tile-orange) bg-[color-mix(in_oklab,var(--tg-tile-orange)_13%,var(--tg-card))] px-3.5 py-3" data-block="mail-agent-browser">
        <AlertTitle className="line-clamp-none font-semibold text-[length:var(--fs-body)]"><span aria-hidden className="mr-2">❗️</span>{s.checkTitle}</AlertTitle>
        <AlertDescription className={cn("gap-0.5 text-foreground", BODY)}><span>{s.checkText}</span><b className="break-words font-semibold" data-block="mail-agent-name">{name}</b>{browser?.claude ? <span className={SMALL}>{fill(s.account, { account: browser.claude })}</span> : null}</AlertDescription>
      </Alert>
      {said ? (
        <div aria-live="polite" className={cn(CARD, "flex-row items-start")} data-block="mail-agent-now" data-stand={stand} role={bad ? "alert" : "status"}>
          {stand === "opening" ? <Spinner aria-hidden className="mt-0.5" /> : <span aria-hidden>{bad ? "❗️" : "👉"}</span>}
          <span className="flex min-w-0 flex-1 flex-col gap-0.5"><b className="font-semibold text-[length:var(--fs-body)] leading-snug">{said.title}</b><span className={SMALL}>{said.text}</span></span>
        </div>
      ) : null}
      <div className={CARD} data-block="mail-agent-who">
        <p className="font-semibold text-[length:var(--fs-body)]" data-block="mlag1">{s.who}</p>
        <ol className="flex flex-col gap-3" data-block="mlag2">{s.does.map((d) => (
          <li className={cn("flex items-start gap-3", BODY)} data-block="mail-agent-act" key={d.text}>
            <span className={cn("grid h-6 min-w-9 shrink-0 place-items-center rounded-[7px] px-1 font-bold text-[length:var(--fs-small)]", d.me ? "bg-primary/10 text-primary" : "bg-(--tg-tile-orange)/20 text-foreground")}>{d.me ? <Bot aria-hidden className="size-[18px]" /> : s.you}</span><span>{d.text}</span>
          </li>
        ))}</ol>
      </div>
    </>
  )
}
