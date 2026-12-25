"use client"
// @local — «Работа в браузере» (core step 1012-2; the screens 4 and 6 agreed in Telegram 4571–4577, 4664): two switches, the live state with its exact
// reason, the ways on. The switch moves at once and comes back by itself when the browser is not ready — then the sheet offers to connect it. What
// has no code behind it yet is named «скоро», never hidden and never a dead button.
import { ChevronRight } from "lucide-react"
import { useCallback, useEffect, useState } from "react"
import Link from "@/components/tg/tg-link.client"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"
import { StateLine } from "../../../_components/state-line"
import { press, readBrowser } from "@/lib/browser/door.client"
import { type BrowserState, reasonOf } from "@/lib/browser/face"
import { type BrowserWords, put } from "../../../_libs/words.i18n"

const CARD = "rounded-xl bg-[var(--tg-card)]"
/** The shadcn switch at the size of a phone's own (50 × 30). */
const BIG = "h-[30px] w-[50px] [&_[data-slot=switch-thumb]]:size-[26px] [&_[data-slot=switch-thumb]]:shadow-sm [&_[data-slot=switch-thumb]]:data-[state=checked]:translate-x-[21px] [&_[data-slot=switch-thumb]]:data-[state=unchecked]:translate-x-px"

function Turn({ said, on, disabled, onTurn, soon }: { said: { title: string; text: string }; on: boolean; disabled?: boolean; onTurn?: (v: boolean) => void; soon?: string }) {
  return (
    <div className="flex items-center gap-3.5" data-block="browser-turn">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5" data-block="browser-turn-words">
        <span className="font-semibold text-[length:var(--fs-body)]">{said.title}</span>
        <span className="text-pretty text-[length:var(--fs-small)] text-muted-foreground leading-snug">{said.text}</span>
      </div>
      <span className="flex shrink-0 flex-col items-center gap-1.5">
        <Switch aria-label={said.title} checked={on} className={BIG} disabled={disabled} onCheckedChange={onTurn} />
        {soon ? <Badge data-block="brsn1" variant="secondary">{soon}</Badge> : null}
      </span>
    </div>
  )
}

function Way({ href, title, soon }: { href?: string; title: string; soon?: string }) {
  const body = <><span className="min-w-0 flex-1 truncate">{title}</span>{soon ? <Badge data-block="brsn2" variant="secondary">{soon}</Badge> : <ChevronRight aria-hidden className="size-4 text-muted-foreground opacity-60" />}</>
  const look = cn(CARD, "flex min-h-[47px] items-center gap-2 px-3.5 text-[length:var(--fs-body)]")
  return href ? <Link className={cn(look, "active:bg-muted")} href={href}>{body}</Link> : <div className={cn(look, "text-muted-foreground")} data-block="browser-way-soon">{body}</div>
}

export function Work({ lang, words: w }: { lang: string; words: BrowserWords }) {
  const [state, setState] = useState<BrowserState | null | "wait">("wait")
  const [turning, setTurning] = useState<boolean | null>(null) // where the finger has put the switch, until the answer
  const [sheet, setSheet] = useState(false)
  const [note, setNote] = useState("")
  const base = `/${lang}/browser`

  const load = useCallback(async (fresh: boolean) => setState(await readBrowser(lang, fresh)), [lang])
  useEffect(() => {
    // the plate of the home could not turn it on: the sheet stands at once
    if (new URLSearchParams(window.location.search).get("connect") === "1") { setSheet(true); window.history.replaceState(null, "", window.location.pathname) }
    void load(false)
    const back = () => { if (document.visibilityState === "visible") void load(true) }
    document.addEventListener("visibilitychange", back)
    return () => document.removeEventListener("visibilitychange", back)
  }, [load])

  const turn = async (on: boolean) => {
    setNote("")
    setTurning(on)
    const r = await press(lang, { do: on ? "on" : "off" })
    if (r.state) setState(r.state)
    setTurning(null)
    if (r.ok) return
    if (r.error === "not_ready") setSheet(true)
    else setNote(r.error === "stale" || r.error === "no-data" ? w.stale : r.error === "not-owner" || r.error === "not-hq" ? w.notOwner : w.failed)
  }

  if (state === "wait") return (
    <div aria-busy="true" className="flex flex-col gap-3 px-3 pt-3.5" data-block="browser-work-wait">
      <Skeleton className="h-[8.6rem] rounded-xl" /><Skeleton className="h-[5.6rem] rounded-xl" /><Skeleton className="h-[47px] rounded-xl" /><Skeleton className="h-[47px] rounded-xl" /><Skeleton className="h-[47px] rounded-xl" />
    </div>
  )
  if (!state?.here) return (
    <div className="flex flex-col items-center gap-3 px-6 pt-16 text-center" data-block="browser-silent" role="alert">
      <p data-block="brsl1">{w.silent}</p><Button className="h-11" onClick={() => { setState("wait"); void load(true) }} variant="secondary">{w.again}</Button>
    </div>
  )
  const why = reasonOf(state)
  const line = turning || (state.allowed && state.ready === "checking") ? { dot: "gray" as const, ...w.checking }
    : why && why !== "forbidden" && !state.allowed ? { dot: "orange" as const, title: w.notYet, text: w.lack[why] }
    : why ? { dot: why === "forbidden" ? "gray" as const : "orange" as const, title: w.why[why].title, text: why === "not_seen" && state.account ? put(w.seenAs, { account: state.account }) : w.why[why].text }
    : { dot: "green" as const, title: w.ready.title, text: state.browser?.name ? put(w.ready.text, { name: state.browser.name }) : w.readyNoName }
  return (
    <div className="flex flex-col gap-3 px-3 pt-3.5" data-block="browser-work-body">
      <div className={cn(CARD, "flex flex-col gap-3 px-3.5 py-3")} data-block="browser-mine">
        <Turn disabled={turning !== null} on={turning ?? Boolean(state.allowed)} onTurn={(v) => void turn(v)} said={w.mine} />
        <Link className="flex items-center gap-2 border-border border-t pt-3" data-block="browser-mine-state" href={`${base}/why`}>
          <StateLine busy={line.title === w.checking.title} dot={line.dot} text={line.text} title={line.title} />
          {why ? <ChevronRight aria-hidden className="size-4 text-muted-foreground opacity-60" /> : null}
        </Link>
      </div>
      {note ? <p className="px-3.5 text-[length:var(--fs-small)] text-destructive" data-block="browser-note" role="alert">{note}</p> : null}
      <div className={cn(CARD, "px-3.5 py-3")} data-block="browser-self"><Turn disabled on={false} said={w.self} soon={w.soon} /></div>
      <div className="flex flex-col gap-2" data-block="browser-ways">
        <Way href={`${base}/connect`} title={w.other} />
        <Way soon={w.soon} title={w.consents} />
        <Way href={`${base}/journal`} title={w.journal} />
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
