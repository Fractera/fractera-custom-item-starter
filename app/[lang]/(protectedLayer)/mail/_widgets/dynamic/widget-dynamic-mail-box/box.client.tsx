"use client"
// @local — «Настройки почты» (core step 1015, the agreed screen 46): does it work and when it looked, three switches, the ways on, the way out. A switch whose work is not built yet (`notYet` of the mail's own answer) stands with «скоро»
// and does not move: it comes alive by itself when «Почта» stops naming it. Turning off asks first and says what stays where.
import { ChevronRight } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import Link from "@/components/tg/tg-link.client"
import { TG_SETTING, TgTurn, TgWay } from "@/components/tg/tg-settings.client"
import { TgStateLine } from "@/components/tg/tg-state-line"
import { openOutside } from "@/components/tg/tg-outside.client"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { actMail } from "@/lib/mail/door.client"
import { reasonOf, stepOf, type MailSettings } from "@/lib/mail/face"
import { cn } from "@/lib/utils"
import { fill } from "@/lib/words"
import { DigestSheet } from "../../../_components/digest-sheet.client"
import { MailGone } from "../../../_components/mail-gone.client"
import { useMail } from "../../../_components/use-mail.client"
import type { MailWords } from "../../../_libs/words.i18n"

type Turned = "urgentNow" | "digest" | "spamOut"

export function Box({ lang, words: w }: { lang: string; words: MailWords }) {
  const { state, setState, load } = useMail(lang)
  const [turning, setTurning] = useState<{ what: Turned | "on"; to: boolean } | null>(null)
  const [note, setNote] = useState(""), [sheet, setSheet] = useState<"off" | "digest" | null>(null)
  const [left, setLeft] = useState<{ note: string; passwordPage?: string } | null>(null) // what stays at Google after the mail was turned off, in the mail's own words
  const router = useRouter(), b = w.box, base = `/${lang}/mail`

  if (state === "wait") return <div aria-busy="true" className="flex flex-col gap-3 px-3 pt-3.5" data-block="mail-box-wait"><Skeleton className="h-[4.1rem] rounded-xl" />{[0, 1, 2].map((i) => <Skeleton className="h-[4.4rem] rounded-xl" key={i} />)}{[0, 1, 2, 3].map((i) => <Skeleton className="h-[47px] rounded-xl" key={i} />)}</div>
  if (!state?.here) return <MailGone absent={state?.here === false} onAgain={() => void load()} words={w} />
  const s = state.settings
  if (stepOf(state) === "connect" || !s) return (
    <div className="flex flex-col gap-3 px-3 pt-3.5" data-block="mail-box-none"><TgWay href={`${base}/connect`} title={w.allow.title} /></div>
  )
  const reason = reasonOf(state), off = !s.on, soon = (k: Turned) => Boolean(s.notYet?.includes(k))
  const looked = state.looked ? new Intl.DateTimeFormat(lang, { hour: "2-digit", minute: "2-digit" }).format(new Date(state.looked * 1000)) : null
  const line = fill(looked ? b.looked : b.notYet, { address: state.box?.address ?? "", at: looked ?? "" })

  const set = async (what: Turned | "on", to: boolean, body: Partial<MailSettings>) => {
    setNote("")
    setTurning({ what, to })
    const r = await actMail<{ settings: MailSettings; off?: { note: string; passwordPage?: string } }>(lang, { do: "set", ...body })
    setTurning(null)
    setLeft(r.ok && r.off ? r.off : null)
    if (r.ok && r.settings) setState((was) => (was && was !== "wait" ? { ...was, settings: r.settings } : was))
    else if (r.error === "no_password") return router.push(`${base}/connect?step=password`)
    else setNote(r.why ?? b.failed)
    if (what === "on") await load()
  }
  const turned = (k: Turned, on: boolean) => (turning?.what === k ? turning.to : on)
  return (
    <div className="flex flex-col gap-3 px-3 pt-3.5" data-block="mail-box-body" data-state={state.state}>
      <Link className={cn(TG_SETTING, "flex items-center gap-2 px-3.5 py-3 active:bg-muted")} data-block="mail-box-state" href={`${base}/why`}>
        <TgStateLine dot={off ? "gray" : reason ? "orange" : "green"} text={reason ? reason.why : line} title={reason ? reason.title : b.works} />
        {reason ? <ChevronRight aria-hidden className="size-4 text-muted-foreground opacity-60" /> : null}
      </Link>
      {note ? <p className="px-3.5 text-[length:var(--fs-small)] text-destructive" data-block="mail-box-note" role="alert">{note}</p> : null}
      {left ? (
        <div className={cn(TG_SETTING, "flex flex-col gap-1 px-3.5 py-3")} data-block="mail-box-left" role="status">
          <p className="text-pretty text-[length:var(--fs-small)] leading-snug" data-block="mlbx1">{left.note}</p>
          {left.passwordPage ? <Button className="h-9 w-fit gap-0.5 px-0 font-normal text-[length:var(--fs-small)]" onClick={() => openOutside(left.passwordPage ?? "")} type="button" variant="link">{w.offSheet.open}<ChevronRight aria-hidden className="size-4" /></Button> : null}
        </div>
      ) : null}
      <div className={cn(TG_SETTING, "px-3.5 py-3")} data-block="mail-box-urgent"><TgTurn {...b.urgent} disabled={off || soon("urgentNow") || turning !== null} on={turned("urgentNow", s.urgentNow)} onTurn={(v) => void set("urgentNow", v, { urgentNow: v })} soon={soon("urgentNow") ? b.soon : null} /></div>
      <div className={cn(TG_SETTING, "px-3.5 py-3")} data-block="mail-box-digest"><TgTurn disabled={off || soon("digest") || turning !== null} on={turned("digest", s.digest.on)} onTurn={(v) => void set("digest", v, { digest: { ...s.digest, on: v } })} onWords={off ? undefined : () => setSheet("digest")} soon={soon("digest") ? b.soon : null} text={fill(b.digest.text, { at: s.digest.at })} title={b.digest.title} /></div>
      <div className={cn(TG_SETTING, "px-3.5 py-3")} data-block="mail-box-spam"><TgTurn {...b.spam} disabled={off || soon("spamOut") || turning !== null} on={turned("spamOut", s.spamOut)} onTurn={(v) => void set("spamOut", v, { spamOut: v })} soon={soon("spamOut") ? b.soon : null} /></div>
      <div className="flex flex-col gap-2" data-block="mail-box-ways">
        <TgWay aside={String(state.counts?.closed ?? 0)} href={`${base}/closed`} title={b.closed} />
        <TgWay aside={state.counts?.rules ? String(state.counts.rules) : null} href={`${base}/rules`} title={b.rules} />
        <TgWay aside={b.modeNow} href={`${base}/mode`} title={b.mode} />
        {off ? <TgWay disabled={turning !== null} onPress={() => void set("on", true, { on: true })} title={b.on} /> : <TgWay danger disabled={turning !== null} onPress={() => setSheet("off")} title={b.off} />}
      </div>
      <DigestSheet lang={lang} onOpenChange={(v) => setSheet(v ? "digest" : null)} onSaved={() => void load()} open={sheet === "digest"} settings={s} words={w} />
      <Sheet onOpenChange={(v) => setSheet(v ? "off" : null)} open={sheet === "off"}>
        <SheetContent className="gap-0 rounded-t-[22px] px-[18px] pt-2.5 pb-7" data-block="mail-off-sheet" showCloseButton={false} side="bottom">
          <span aria-hidden className="mx-auto mb-3 h-[5px] w-10 rounded-full bg-border" />
          <SheetTitle className="font-bold text-[length:var(--fs-h3)] leading-tight">{w.offSheet.title}</SheetTitle>
          <SheetDescription className="mt-1 mb-3.5 text-pretty text-[length:var(--fs-body)] text-muted-foreground leading-snug">{w.offSheet.text}</SheetDescription>
          <div className="flex gap-2" data-block="mail-off-acts">
            <Button className="h-12 flex-1 rounded-[13px] font-semibold text-[length:var(--fs-body)]" onClick={() => setSheet(null)} type="button" variant="secondary">{w.offSheet.stay}</Button>
            <Button className="h-12 flex-1 rounded-[13px] font-semibold text-[length:var(--fs-body)]" onClick={() => { setSheet(null); void set("on", false, { on: false }) }} type="button" variant="destructive">{w.offSheet.go}</Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}
