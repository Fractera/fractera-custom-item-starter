// @part tg-mark — by whose clock an hour lives, said under a row of the Mini App (core step 1036-5; Roma, 2026-12-29, Telegram 5900: «будут идти с отметкой созданные в Нью-Йорке»; the screen 8 agreed in 5939): a small
// globe and the words in the colour of the text, never quiet. The words are made by `markOf` (lib/cron/mark.mjs). Presentational, no icon map: a server's list and a browser's island draw the same line; no words, nothing drawn.
import { Globe } from "lucide-react"
import { cn } from "@/lib/utils"
import { unbroken } from "@/lib/words"

export function TgMark({ text, className }: { text?: string | null; className?: string }) {
  if (!text) return null
  return (
    <span className={cn("mt-0.5 flex min-w-0 items-start gap-[5px] font-medium text-[length:var(--fs-small)] text-foreground leading-[1.357]", className)} data-block="tg-mark">
      <Globe aria-hidden className="mt-[2.5px] size-3.5 shrink-0 text-(--tg-tile-blue)" />
      <span className="min-w-0 text-pretty">{unbroken(text)}</span>
    </span>
  )
}
