// @local — a notice of the browser in a talk (core step 1012-2, the agreed screens 1–3 and 9): a small browser window — the address on top, then what
// happened and what to press. It never looks like a message. Four tones: done — green, need — orange, ask — blue, stop — grey.
import { LockKeyhole } from "lucide-react"
import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

export type NoticeTone = "done" | "need" | "ask" | "stop"
const BAR: Record<NoticeTone, string> = { done: "bg-(--tg-tile-green)/25", need: "bg-(--tg-tile-orange)/30", ask: "bg-(--tg-tile-blue)/20", stop: "bg-(--tg-tile-gray)/25" }

export function BrowserNotice({ tone, site, title, text, children }: { tone: NoticeTone; site: string; title: string; text: string; children?: ReactNode }) {
  return (
    <section className="mt-2 w-full overflow-hidden rounded-2xl bg-[var(--tg-card)] shadow-md" data-block="browser-notice" data-tone={tone}>
      <div className={cn("flex px-1.5 py-1.5", BAR[tone])} data-block="browser-notice-bar">
        <span className="flex h-8 min-w-0 items-center gap-1.5 rounded-lg bg-[var(--tg-card)] px-2.5 text-[length:var(--fs-small)]"><LockKeyhole aria-hidden className="size-3.5 shrink-0" /><span className="truncate">{site}</span></span>
      </div>
      <div className="flex flex-col gap-0.5 px-3.5 pt-3 pb-3.5" data-block="browser-notice-body">
        <p className="font-semibold text-[length:var(--fs-body)] leading-snug" data-block="brnt1">{title}</p>
        <p className="text-pretty text-[length:var(--fs-body)] text-muted-foreground leading-snug" data-block="brnt2">{text}</p>
        {children ? <div className="mt-3 flex flex-col gap-1.5" data-block="browser-notice-acts">{children}</div> : null}
      </div>
    </section>
  )
}
