"use client"
// @local — a window from below over a matter's talk (node step 968-B4), so the person never loses the place in it: the secretary's question opens its times here. The strip «Шаги | Артефакты» that stood in this file
// gave way to the three sides of a matter (core step 1011-11, Telegram 4293). Bound to this widget.

import type { ReactNode } from "react"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"

/** A sheet from below over the talk: its title with the count, the matter's name under it. No focus on open — on a phone a ring on
 *  the first button reads as a pressed one (the bench, mock round 3). */
export function TgMatterSheet({ open, onClose, title, count, matter, children }: {
  open: boolean; onClose: () => void; title: string; count: number | null; matter: string; children: ReactNode
}) {
  return (
    <Sheet onOpenChange={(v) => { if (!v) onClose() }} open={open}>
      <SheetContent
        className="max-h-[86dvh] gap-0 rounded-t-2xl border-0 bg-[var(--tg-page)] p-0"
        data-block="tg-matter-sheet"
        onOpenAutoFocus={(e) => e.preventDefault()}
        side="bottom"
      >
        <SheetHeader className="gap-0.5 px-4 pt-4 pb-3">
          <SheetTitle className="flex items-baseline gap-2 text-[length:var(--fs-h3)]">
            {title}
            {count !== null ? <span className="font-normal tabular-nums text-muted-foreground">{count}</span> : null}
          </SheetTitle>
          <SheetDescription className="text-[length:var(--fs-small)]">{matter}</SheetDescription>
        </SheetHeader>
        <div className="flex min-h-0 flex-col gap-3 overflow-y-auto px-3 pb-8" data-block="tg-matter-sheet-body">{children}</div>
      </SheetContent>
    </Sheet>
  )
}
