"use client"
// @local — «План»: what the person has at this minute (core step 984; Roma, 2026-12-18, Telegram 2508–2538, the mock agreed; 2026-12-23,
// 3945: one cycle with «Дела» and «Карта дня»): the matter under the needle and its three faces — its talk, its artifact, its map. The dial
// above changes the matter, a face stays the same while the dial runs. `beside` — how many more run at this minute: the way to «Дела».

import { Check, FileText, Map as MapIcon, MessageCircle, type LucideIcon } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { TILE } from "@/components/tg/tg-tone"
import { cn } from "@/lib/utils"
import type { DayMatter } from "./board.client"

export type Face = "chat" | "artifact" | "map"
export type MomentWords = Record<Face, string> & { faces: string; done: string; toChat: string; besideHere: string }
const FACES: { key: Face; icon: LucideIcon }[] = [{ key: "chat", icon: MessageCircle }, { key: "artifact", icon: FileText }, { key: "map", icon: MapIcon }]

export function FaceTabs({ value, onChange, words }: { value: Face; onChange: (f: Face) => void; words: MomentWords }) {
  return (
    <Tabs className="shrink-0 px-3" data-block="tg-moment-faces" onValueChange={(v) => onChange(v as Face)} value={value}>
      <TabsList aria-label={words.faces} className="h-11 w-full">
        {FACES.map(({ key, icon: Icon }) => <TabsTrigger className="h-full flex-1 gap-1.5" key={key} value={key}><Icon aria-hidden className="size-4" />{words[key]}</TabsTrigger>)}
      </TabsList>
    </Tabs>
  )
}

export function MomentSheet({ matter, icon, beside, boardHref, words, children }: { matter: DayMatter; icon: ReactNode; beside: number; boardHref: string; words: MomentWords; children: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col gap-4 rounded-t-2xl bg-[var(--tg-card)] px-4 pt-4 pb-24 shadow-[0_-1px_0_var(--border)]" data-block="tg-moment">
      <div className="flex items-center gap-3" data-block="tg-moment-head">
        <span className={cn("grid size-14 shrink-0 place-items-center rounded-xl text-(--tg-tile-fg)", TILE[matter.tone])} data-block="tg-moment-cover">{icon}</span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5" data-block="tg-moment-title">
          <h2 className="font-semibold text-[length:var(--fs-h4)] leading-tight">{matter.title}</h2>
          <span className="truncate text-[length:var(--fs-small)] text-foreground/65">{matter.path}</span>
        </div>
        {beside ? (
          <Link aria-label={words.besideHere.replace("{n}", String(beside))} className="flex h-11 shrink-0 items-center px-1" href={boardHref}><Badge className="border-0 bg-(--tg-tile-blue)/12 px-2 font-semibold text-[color-mix(in_oklab,var(--tg-tile-blue)_72%,var(--foreground))] text-[length:var(--fs-small)] tabular-nums">+{beside}</Badge></Link>
        ) : null}
      </div>
      {children}
      <div className="fixed inset-x-0 bottom-0 grid grid-cols-2 gap-2 border-border border-t bg-[var(--tg-card)] px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]" data-block="tg-moment-acts">
        <Button className="h-11" variant="secondary"><Check aria-hidden className="size-4" />{words.done}</Button>
        <Link className={cn(buttonVariants(), "h-11")} href={matter.chat}><MessageCircle aria-hidden className="size-4" />{words.toChat}</Link>
      </div>
    </div>
  )
}
