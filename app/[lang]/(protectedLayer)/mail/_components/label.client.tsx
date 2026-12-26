"use client"
// @local — the coloured label of a rule of the mail (core step 1015; Roma, 2026-12-26, Telegram 4896): the same colours as in the feed and in the bot's picture (`--chat-label-*`, styles/globals.css).
import type { CSSProperties } from "react"
import { Badge } from "@/components/ui/badge"
import type { LabelColor } from "@/lib/mail/face"

export function Label({ color, name }: { color: LabelColor; name: string }) {
  return (
    <Badge className="max-w-full gap-1.5 rounded-[7px] bg-[color-mix(in_oklab,var(--label)_18%,transparent)] px-2 py-1 font-bold text-[length:var(--fs-small)] text-foreground" data-block="mail-label" data-color={color} style={{ "--label": `var(--chat-label-${color})` } as CSSProperties} variant="secondary">
      <span aria-hidden className="size-2.5 shrink-0 rounded-full bg-[var(--label)]" /><span className="truncate">{name}</span>
    </Badge>
  )
}
