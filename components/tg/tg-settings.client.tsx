"use client"
// @part tg-settings — the settings of a branch, each on a card of its own (core step 1012-2, the browser's screen 4; 1015, the mail's 46–47): a named switch of a
// phone's size (`TgTurn`) and a way on (`TgWay`). What has no code behind it yet wears `soon` — named, never hidden and never a dead button.
import { ChevronRight } from "lucide-react"
import type { ReactNode } from "react"
import Link from "@/components/tg/tg-link.client"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"

/** The card every setting stands on. */
export const TG_SETTING = "rounded-xl bg-[var(--tg-card)]"
/** The shadcn switch at the size of a phone's own (50 × 30). */
const BIG = "h-[30px] w-[50px] [&_[data-slot=switch-thumb]]:size-[26px] [&_[data-slot=switch-thumb]]:shadow-sm [&_[data-slot=switch-thumb]]:data-[state=checked]:translate-x-[21px] [&_[data-slot=switch-thumb]]:data-[state=unchecked]:translate-x-px"

/** `media` — what stands before the words (a sender's letter); `sub` — one more quiet line under them; `onWords` — a press on the words (the hour of a digest). */
export function TgTurn({ title, text, sub, on, disabled, onTurn, onWords, soon, media }: { title: string; text: string; sub?: string | null; on: boolean; disabled?: boolean; onTurn?: (v: boolean) => void; onWords?: () => void; soon?: string | null; media?: ReactNode }) {
  const words = (
    <>
      <span className="font-semibold text-[length:var(--fs-body)]">{title}</span>
      <span className="text-pretty break-words text-[length:var(--fs-small)] text-muted-foreground leading-snug">{text}</span>
      {sub ? <span className="text-[length:var(--fs-small)] text-muted-foreground leading-snug">{sub}</span> : null}
    </>
  )
  const box = "flex min-w-0 flex-1 flex-col gap-0.5"
  return (
    <div className="flex items-center gap-3.5" data-block="tg-turn">
      {media}
      {onWords ? <Button className={cn(box, "h-auto items-start whitespace-normal rounded-none p-0 text-left font-normal hover:bg-transparent")} onClick={onWords} type="button" variant="ghost">{words}</Button> : <div className={box} data-block="tg-turn-words">{words}</div>}
      <span className="flex shrink-0 flex-col items-center gap-1.5">
        <Switch aria-label={title} checked={on} className={BIG} disabled={disabled} onCheckedChange={onTurn} />
        {soon ? <Badge data-block="tgtrn1" variant="secondary">{soon}</Badge> : null}
      </span>
    </div>
  )
}

/** `aside` — what stands there now («2», «обычный»); `danger` — it takes something away. */
export function TgWay({ href, title, soon, aside, onPress, danger, disabled }: { href?: string; title: string; soon?: string | null; aside?: string | null; onPress?: () => void; danger?: boolean; disabled?: boolean }) {
  const body = (
    <>
      <span className={cn("min-w-0 flex-1 truncate text-left", danger && "text-destructive")}>{title}</span>
      {aside ? <span className="text-muted-foreground tabular-nums">{aside}</span> : null}
      {soon ? <Badge data-block="tgway1" variant="secondary">{soon}</Badge> : danger ? null : <ChevronRight aria-hidden className="size-4 text-muted-foreground opacity-60" />}
    </>
  )
  const look = cn(TG_SETTING, "flex min-h-[47px] w-full items-center gap-2 px-3.5 text-[length:var(--fs-body)]")
  if (onPress) return <Button className={cn(look, "h-auto justify-start font-normal hover:bg-[var(--tg-card)] active:bg-muted")} disabled={disabled} onClick={onPress} type="button" variant="ghost">{body}</Button>
  return href ? <Link className={cn(look, "active:bg-muted")} href={href}>{body}</Link> : <div className={cn(look, "text-muted-foreground")} data-block="tg-way-soon">{body}</div>
}
