"use client"
// @local — «Сейчас нельзя» of the mail (core step 1015, the agreed screen 45: «на самой странице будет одна, та, что случилась»): the exact reason in the words of «Почта» itself and the one thing that helps — new letters of the
// password, the switch, or nothing: it passes by itself and says when.
import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "@/components/tg/tg-link.client"
import { TG_SETTING } from "@/components/tg/tg-settings.client"
import { TgStateLine } from "@/components/tg/tg-state-line"
import { Button, buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { actMail } from "@/lib/mail/door.client"
import { asksPassword, reasonOf } from "@/lib/mail/face"
import { cn } from "@/lib/utils"
import { MailGone } from "../../../_components/mail-gone.client"
import { useMail } from "../../../_components/use-mail.client"
import type { MailWords } from "../../../_libs/words.i18n"

const BIG = "mt-1 h-12 rounded-[13px] text-[length:var(--fs-body)]"

export function Why({ lang, words: w }: { lang: string; words: MailWords }) {
  const { state, load } = useMail(lang)
  const [busy, setBusy] = useState(false)
  const router = useRouter()
  if (state === "wait") return <div aria-busy="true" className="px-3 pt-3.5" data-block="mail-why-wait"><Skeleton className="h-[4.6rem] rounded-xl" /></div>
  if (!state?.here) return <MailGone absent={state?.here === false} onAgain={() => void load()} words={w} />
  const reasons = state.reasons ?? [], now = reasonOf(state), connect = `/${lang}/mail/connect?step=password`
  const turnOn = async () => {
    setBusy(true)
    const r = await actMail(lang, { do: "set", on: true })
    // its password was erased when it was turned off: the way back on leads through the secure window
    if (!r.ok && r.error === "no_password") return router.push(connect)
    await load()
    setBusy(false)
  }
  return (
    <div className="flex flex-col gap-3 px-3 pt-3.5" data-block="mail-why-list" data-now={now?.code}>
      {reasons.length ? reasons.map((r) => (
        <div className={cn(TG_SETTING, "flex px-3.5 py-3")} data-block="mail-why-one" data-reason={r.code} key={r.code}><TgStateLine dot={r.code === "off_by_you" ? "gray" : "orange"} text={r.why} title={r.title} /></div>
      )) : <div className={cn(TG_SETTING, "flex px-3.5 py-3")} data-block="mail-why-none"><TgStateLine dot="green" text={w.why.works.text} title={w.why.works.title} /></div>}
      {asksPassword(now) ? <Link className={cn(buttonVariants(), BIG)} href={connect}>{w.why.enter}</Link> : null}
      {now?.code === "off_by_you" ? <Button className={BIG} disabled={busy} onClick={() => void turnOn()} type="button">{busy ? <Spinner aria-hidden /> : null}{w.why.turnOn}</Button> : null}
    </div>
  )
}
