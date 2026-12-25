"use client"
// @local — the top of the helper (core step 1012-2, the agreed screens 7–9): where the person is with ☰, and the five steps with what is done.
import { Check, Menu } from "lucide-react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { H2 } from "@/components/ui/typography"
import { cn } from "@/lib/utils"
import type { ConnectUi } from "./ui.i18n"

export type Mark = "done" | "now" | "next" | "told"
const CIRCLE: Record<Mark, string> = { done: "bg-(--tg-tile-green) text-(--tg-tile-fg)", now: "bg-primary text-primary-foreground", told: "bg-muted ring-2 ring-(--tg-tile-green)", next: "bg-muted text-muted-foreground" }

export function ConnectTop({ ui, marks, ways }: { ui: ConnectUi; marks: Mark[]; ways: { label: string; href: string }[] }) {
  const router = useRouter(), at = marks.indexOf("now")
  return (
    <div className="sticky top-0 z-10 flex flex-col gap-1.5 bg-[color-mix(in_oklab,var(--tg-card)_45%,transparent)] px-2.5 pt-2 pb-2 backdrop-blur-md" data-block="browser-connect-top">
      <div className="flex min-h-11 items-center rounded-xl bg-[var(--tg-card)]" data-block="browser-connect-where">
        <DropdownMenu>
          <DropdownMenuTrigger asChild><Button aria-label={ui.menu} className="size-11 shrink-0" size="icon" type="button" variant="ghost"><Menu aria-hidden className="size-5" /></Button></DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="min-w-56">
            {ways.map((w) => <DropdownMenuItem className="min-h-11 text-[length:var(--fs-body)]" key={w.href} onClick={() => router.push(w.href)}>{w.label}</DropdownMenuItem>)}
          </DropdownMenuContent>
        </DropdownMenu>
        <H2 aria-level={1} className="min-w-0 truncate font-normal text-[length:var(--fs-body)] md:text-[length:var(--fs-body)]" data-block="browser-connect-title" variant="ui">{ui.crumb} › <span className="font-semibold">{ui.title}</span></H2>
      </div>
      <ol aria-label={at >= 0 ? ui.of.replace("{n}", String(at + 1)).replace("{name}", ui.steps[at]) : ui.done.title} className="flex justify-between rounded-xl bg-[var(--tg-card)] px-2.5 py-2.5" data-block="browser-connect-steps">
        {ui.steps.map((name, i) => (
          <li aria-current={marks[i] === "now" ? "step" : undefined} className={cn("flex min-w-[52px] flex-col items-center gap-1.5 whitespace-nowrap text-[12px]", marks[i] === "now" ? "font-semibold text-foreground" : "text-muted-foreground")} data-block="browser-connect-step" data-mark={marks[i]} key={name}>
            <span className={cn("grid size-[22px] place-items-center rounded-full font-semibold tabular-nums", CIRCLE[marks[i]])}>{marks[i] === "done" ? <Check aria-hidden className="size-3.5" strokeWidth={3} /> : i + 1}</span>
            <span>{name}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}
