// @part tg-notice — what happened with a helper of the node, inside a talk (core step 1012-2, the browser's screens 1–3 and 9; 1015, the mail's 7): the thing
// it speaks of on a coloured band — a site, a mailbox — then what happened, its numbers and what to press. It never looks like a message. Four tones: done —
// green, need — orange, ask — blue, stop — grey.
import { LockKeyhole, type LucideIcon } from "lucide-react"
import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

export type NoticeTone = "done" | "need" | "ask" | "stop"
const BAR: Record<NoticeTone, string> = { done: "bg-(--tg-tile-green)/25", need: "bg-(--tg-tile-orange)/30", ask: "bg-(--tg-tile-blue)/20", stop: "bg-(--tg-tile-gray)/25" }

/** `rows` — its numbers: a word and a value, a hairline above each. `aside` — the hour, at the end of the band. */
export function TgNotice({ tone, about, aside, title, text, rows, Icon = LockKeyhole, children }: { tone: NoticeTone; about: string; aside?: string | null; title: string; text: string; rows?: { label: string; value: string }[]; Icon?: LucideIcon; children?: ReactNode }) {
  return (
    <section className="mt-2 w-full overflow-hidden rounded-2xl bg-[var(--tg-card)] shadow-md" data-block="tg-notice" data-tone={tone}>
      <div className={cn("flex items-center justify-between gap-2 px-1.5 py-1.5", BAR[tone])} data-block="tg-notice-bar">
        <span className="flex h-8 min-w-0 items-center gap-1.5 rounded-lg bg-[var(--tg-card)] px-2.5 text-[length:var(--fs-small)]"><Icon aria-hidden className="size-3.5 shrink-0" /><span className="truncate">{about}</span></span>
        {aside ? <span className="shrink-0 pr-2 font-medium text-[length:var(--fs-small)] tabular-nums">{aside}</span> : null}
      </div>
      <div className="flex flex-col gap-0.5 px-3.5 pt-3 pb-3.5" data-block="tg-notice-body">
        <p className="font-semibold text-[length:var(--fs-body)] leading-snug" data-block="tgntc1">{title}</p>
        <p className="text-pretty text-[length:var(--fs-body)] text-muted-foreground leading-snug" data-block="tgntc2">{text}</p>
        {rows?.length ? (
          <dl className="mt-2" data-block="tg-notice-rows">
            {rows.map((r) => <div className="flex min-h-10 items-center justify-between gap-3 border-border border-t text-[length:var(--fs-body)]" data-block="tg-notice-row" key={r.label}><dt data-block="tgntc3">{r.label}</dt><dd className="font-semibold tabular-nums" data-block="tgntc4">{r.value}</dd></div>)}
          </dl>
        ) : null}
        {children ? <div className="mt-3 flex flex-col gap-1.5" data-block="tg-notice-acts">{children}</div> : null}
      </div>
    </section>
  )
}
