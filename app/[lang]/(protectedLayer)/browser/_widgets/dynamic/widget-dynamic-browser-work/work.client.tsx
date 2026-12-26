"use client"
// @local — «Работа в браузере» (core step 1012-2; the screens 4 and 6 agreed in Telegram 4571–4577, 4664): two switches, the live state with its exact
// reason, the ways on. The switch moves at once and comes back by itself when the browser is not ready — then the sheet offers to connect it. What
// has no code behind it yet is named «скоро», never hidden and never a dead button.
import { ChevronRight } from "lucide-react"
import { useEffect, useState } from "react"
import Link from "@/components/tg/tg-link.client"
import { TG_SETTING, TgTurn, TgWay } from "@/components/tg/tg-settings.client"
import { tgPost } from "@/components/tg/tg-bridge.client"
import { TgStateLine } from "@/components/tg/tg-state-line"
import { Button, buttonVariants } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import { agoOf } from "@/lib/browser/ago.mjs"
import { hearMessage, press } from "@/lib/browser/door.client"
import { cardOf, reasonOf } from "@/lib/browser/face"
import { useFreshBrowser } from "@/lib/browser/fresh.client"
import { type BrowserWords, put } from "../../../_libs/words.i18n"

export function Work({ lang, words: w }: { lang: string; words: BrowserWords }) {
  const { state, look, asked, now, took, check } = useFreshBrowser(lang)
  const [turning, setTurning] = useState<boolean | null>(null) // where the finger has put the switch, until the answer
  const [sheet, setSheet] = useState(false)
  const [note, setNote] = useState("")
  const base = `/${lang}/browser`

  useEffect(() => {
    // the plate of the home could not turn it on: the sheet stands at once
    if (new URLSearchParams(window.location.search).get("connect") === "1") { setSheet(true); window.history.replaceState(null, "", window.location.pathname) }
    void hearMessage(lang).then((over) => { if (over) tgPost("web_app_close") })
  }, [lang])

  const turn = async (on: boolean) => {
    setNote("")
    setTurning(on)
    const r = await press(lang, { do: on ? "on" : "off" })
    if (r.state) took(r.state)
    setTurning(null)
    if (r.ok) return
    if (r.error === "not_ready") setSheet(true)
    else setNote(r.error === "stale" || r.error === "no-data" ? w.stale : r.error === "not-owner" || r.error === "not-hq" ? w.notOwner : w.failed)
  }

  if (!state && !asked) return (
    <div aria-busy="true" className="flex flex-col gap-3 px-3 pt-3.5" data-block="browser-work-wait">
      <Skeleton className="h-[8.6rem] rounded-xl" /><Skeleton className="h-[5.6rem] rounded-xl" /><Skeleton className="h-[47px] rounded-xl" /><Skeleton className="h-[47px] rounded-xl" /><Skeleton className="h-[47px] rounded-xl" />
    </div>
  )
  if (!state?.here) return (
    <div className="flex flex-col items-center gap-3 px-6 pt-16 text-center" data-block="browser-silent" role="alert">
      <p data-block="brsl1">{w.silent}</p><Button className="h-11" onClick={check} variant="secondary">{w.again}</Button>
    </div>
  )
  const card = cardOf(state, look), why = look === "silent" ? null : reasonOf(state)
  const line = turning || card === "checking" ? { dot: "gray" as const, ...w.checking }
    : why && why !== "forbidden" && !state.allowed ? { dot: "orange" as const, title: w.notYet, text: w.lack[why] }
    : why ? { dot: why === "forbidden" ? "gray" as const : "orange" as const, title: w.why[why].title, text: why === "not_seen" && state.account ? put(w.seenAs, { account: state.account }) : w.why[why].text }
    : card === "broken" ? { dot: "orange" as const, ...w.notChecked }
    : { dot: "green" as const, title: w.ready.title, text: [state.browser?.name ? put(w.ready.text, { name: state.browser.name }) : w.readyNoName, state.claude ? put(w.claude, { account: state.claude }) : null, state.checkedAt ? put(w.checked, { ago: agoOf(state.checkedAt, { lang, now }) }) : null].filter(Boolean).join(". ") }
  return (
    <div className="flex flex-col gap-3 px-3 pt-3.5" data-block="browser-work-body">
      <div className={cn(TG_SETTING, "flex flex-col gap-3 px-3.5 py-3")} data-block="browser-mine">
        <TgTurn {...w.mine} disabled={turning !== null} on={turning ?? Boolean(state.allowed)} onTurn={(v) => void turn(v)} />
        <Link className="flex items-center gap-2 border-border border-t pt-3" data-block="browser-mine-state" href={`${base}/why`}>
          <TgStateLine busy={line.title === w.checking.title} dot={line.dot} text={line.text} title={line.title} />
          {why ? <ChevronRight aria-hidden className="size-4 text-muted-foreground opacity-60" /> : null}
        </Link>
        {state.allowed && line.title !== w.checking.title ? <Button className="-mt-2 ml-5 h-9 self-start px-0 font-normal text-[length:var(--fs-body)]" data-block="browser-check-now" onClick={check} type="button" variant="link">{w.checkNow}</Button> : null}
      </div>
      {note ? <p className="px-3.5 text-[length:var(--fs-small)] text-destructive" data-block="browser-note" role="alert">{note}</p> : null}
      <div className={cn(TG_SETTING, "px-3.5 py-3")} data-block="browser-self"><TgTurn {...w.self} disabled on={false} soon={w.soon} /></div>
      <div className="flex flex-col gap-2" data-block="browser-ways">
        <TgWay href={`${base}/connect`} title={w.other} />
        <TgWay soon={w.soon} title={w.consents} />
        <TgWay href={`${base}/journal`} title={w.journal} />
      </div>
      <Sheet onOpenChange={setSheet} open={sheet}>
        <SheetContent className="gap-0 rounded-t-[22px] px-[18px] pt-2.5 pb-7" data-block="browser-connect-sheet" showCloseButton={false} side="bottom">
          <span aria-hidden className="mx-auto mb-3 h-[5px] w-10 rounded-full bg-border" />
          <SheetTitle className="font-bold text-[length:var(--fs-h3)] leading-tight">{w.connect.title}</SheetTitle>
          <SheetDescription className="mt-1 mb-3.5 text-pretty text-[length:var(--fs-body)] text-muted-foreground leading-snug">{w.connect.text}</SheetDescription>
          <div className="flex gap-2" data-block="browser-connect-acts">
            <Button className="h-12 flex-[.55] rounded-[13px] font-semibold text-[length:var(--fs-body)]" onClick={() => setSheet(false)} type="button" variant="secondary">{w.later}</Button>
            <Link className={cn(buttonVariants(), "h-12 flex-1 rounded-[13px] font-semibold text-[length:var(--fs-body)]")} href={`${base}/connect`}>{w.help}</Link>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}
