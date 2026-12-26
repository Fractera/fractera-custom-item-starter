"use client"
// @local — «Сейчас нельзя» (core step 1012-2, the agreed screen 5): every reason there is, in one order; the one that holds now is marked, the others are
// quiet. A reason a phone can help with leads to the helper.
import { useEffect, useState } from "react"
import Link from "@/components/tg/tg-link.client"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { TgStateLine } from "@/components/tg/tg-state-line"
import { readBrowser } from "@/lib/browser/door.client"
import { type BrowserState, REASONS, reasonOf } from "@/lib/browser/face"
import { type BrowserWords, put } from "../../../_libs/words.i18n"

export function Why({ lang, words: w }: { lang: string; words: BrowserWords }) {
  const [state, setState] = useState<BrowserState | null>(null)
  useEffect(() => { void readBrowser(lang).then(setState) }, [lang])
  const now = state?.here ? reasonOf(state) : null
  const helps = now === "no_extension" || now === "not_seen" || now === "chrome_closed"
  return (
    <div className="flex flex-col gap-3 px-3 pt-3.5" data-block="browser-why-list" data-now={now ?? undefined}>
      {state?.here && !now ? <div className="rounded-xl bg-[var(--tg-card)] px-3.5 py-3" data-block="browser-why-none"><TgStateLine dot="green" text={w.whyWork} title={w.ready.title} /></div> : null}
      {REASONS.filter((r) => r !== "claude_limit" || now === r).map((r) => (
        <div className={cn("flex items-start gap-2 rounded-xl bg-[var(--tg-card)] px-3.5 py-3", state?.here && now !== r && "opacity-60")} data-block="browser-why-one" data-reason={r} key={r}>
          <TgStateLine dot={r === "forbidden" ? "gray" : "orange"} text={r === "not_seen" && state?.account ? put(w.seenAs, { account: state.account }) : w.why[r].text} title={w.why[r].title} />
          {now === r ? <Badge data-block="brnw1">{w.now}</Badge> : null}
        </div>
      ))}
      {helps ? <Link className={cn(buttonVariants(), "mt-1 h-12 rounded-[13px] text-[length:var(--fs-body)]")} href={`/${lang}/browser/connect`}>{w.help}</Link> : null}
    </div>
  )
}
