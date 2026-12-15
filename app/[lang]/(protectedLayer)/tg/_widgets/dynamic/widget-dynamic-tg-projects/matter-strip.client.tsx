"use client"
// @local — the strip of a matter's screen and its two sheets (node step 968-B4; Roma 1209: «вверху есть не очень широкая полоска
// состоящая из двух кнопок слева шаги справа артефакт», the mock round 3 approved 2026-12-14 23:54, logs/968-mock3). The strip sticks
// to the top while the talk scrolls; «Шаги» carries a dot of the next contact (the timeline's own tone: planned — active, late — late);
// each button opens a sheet from below over the talk, so the person never loses the place in it.
// Roma 1236 (2026-12-15 00:20 UTC): «когда они заняли свою верхнее позиционирование они превратились из двух в три и кнопка гамбургер
// стала в левом углу чтобы можно было открыть гамбургер в любом положении» — stuck to the top (the head with its ☰ scrolled away), the
// strip grows a third segment on the left: ☰, the Mini App's own drawer (the shell's `useTgMenu`, the same as the head's).

import { FileText, ListChecks, Menu } from "lucide-react"
import { type ReactNode, useEffect, useRef, useState } from "react"
import { DOT, TONE } from "@/_tools/thread-timeline/client/tone"
import { Button } from "@/components/ui/button"
import { ButtonGroup, ButtonGroupSeparator } from "@/components/ui/button-group"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { cn } from "@/lib/utils"
import { useTgMenu } from "../../../_components/tg-shell.client"
import type { TreeUi } from "./ui.i18n"

export type StripSide = "steps" | "artifacts"
type Words = TreeUi["chat"]["strip"] & { steps: string; artifacts: string }

const HALF = "h-full flex-1 gap-2 rounded-none text-[length:var(--fs-body)]"

/** Stuck to the top or not: the strip cut by one pixel above the viewport and standing at its top (the bottom of a short screen cuts it
 *  too — never «stuck» there). */
function useStuck() {
  const ref = useRef<HTMLDivElement>(null)
  const [stuck, setStuck] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === "undefined") return
    const watch = new IntersectionObserver(([e]) => setStuck(e.intersectionRatio < 1 && e.boundingClientRect.top <= 0), { rootMargin: "-1px 0px 0px 0px", threshold: [1] })
    watch.observe(el)
    return () => watch.disconnect()
  }, [])
  return { ref, stuck }
}

export function TgMatterStrip({ steps, artifacts, next, onOpen, ui }: {
  steps: number | null; artifacts: number | null; next: "planned" | "late" | null; onOpen: (side: StripSide) => void; ui: Words
}) {
  const { ref, stuck } = useStuck()
  const menu = useTgMenu()
  return (
    <div
      className="sticky top-0 z-10 -mx-3 bg-[color-mix(in_oklab,var(--tg-card)_45%,transparent)] px-3 pt-1 pb-2 backdrop-blur-md"
      data-block="tg-matter-strip"
      data-stuck={stuck ? "" : undefined}
      ref={ref}
    >
      <ButtonGroup data-block="j14px" aria-label={ui.label} className="h-11 w-full overflow-hidden rounded-xl bg-[var(--tg-card)]">
        {stuck ? (
          <>
            <Button aria-label={menu.label} className="h-full w-12 shrink-0 rounded-none animate-in fade-in zoom-in-95 duration-150 motion-reduce:animate-none" data-tg-strip="menu" onClick={menu.open} size="icon" type="button" variant="ghost">
              <Menu aria-hidden className="size-5" />
            </Button>
            <ButtonGroupSeparator className="self-center data-[orientation=vertical]:h-5" />
          </>
        ) : null}
        <Button className={HALF} data-tg-strip="steps" onClick={() => onOpen("steps")} type="button" variant="ghost">
          <ListChecks aria-hidden className="size-[18px]" />
          <span>{ui.steps}</span>
          <span className="tabular-nums text-muted-foreground">{steps ?? "…"}</span>
          {next ? <span aria-label={ui[next]} className={cn(TONE[next === "late" ? "late" : "active"], DOT, "size-2")} role="img" /> : null}
        </Button>
        <ButtonGroupSeparator className="self-center data-[orientation=vertical]:h-5" />
        <Button className={HALF} data-tg-strip="artifacts" onClick={() => onOpen("artifacts")} type="button" variant="ghost">
          <FileText aria-hidden className="size-[18px]" />
          <span>{ui.artifacts}</span>
          <span className="tabular-nums text-muted-foreground">{artifacts ?? "…"}</span>
        </Button>
      </ButtonGroup>
    </div>
  )
}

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
