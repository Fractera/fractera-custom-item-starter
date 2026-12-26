// @part tg-state-line — one state of a helper of the node: a dot, what it is and what to do (core step 1012-2, the browser's screens 4 and 5; 1015, the mail's 45
// and 46). Green — it works, orange — it needs somebody, grey — the person said so.
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"

export type Dot = "green" | "orange" | "gray"
const DOT: Record<Dot, string> = { green: "bg-(--tg-tile-green)", orange: "bg-(--tg-tile-orange)", gray: "bg-(--tg-tile-gray)" }

export function TgStateLine({ dot, title, text, busy }: { dot: Dot; title: string; text: string; busy?: boolean }) {
  return (
    <span className="flex min-w-0 flex-1 items-start gap-2.5 text-left" data-block="tg-state" data-dot={dot}>
      {busy ? <Spinner aria-hidden className="mt-1 size-3.5 shrink-0 text-muted-foreground" /> : <span aria-hidden className={cn("mt-1.5 size-2.5 shrink-0 rounded-full", DOT[dot])} />}
      <span className="flex min-w-0 flex-col gap-px" data-block="tg-state-words">
        <span className="font-semibold text-[length:var(--fs-body)] leading-snug">{title}</span>
        <span className="text-pretty break-words text-[length:var(--fs-small)] text-muted-foreground leading-snug">{text}</span>
      </span>
    </span>
  )
}
