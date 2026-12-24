"use client"
// @local — the head of a matter's screen and of a day's (core step 1011-11; Roma, 2026-12-24, Telegram 4285, 4293: «каждое дело именно тут имеет переключатель»): where the person is, the drawer, and
// the three sides — its talk, its artifact, its map. One head for both, because a day is a matter. `acts` — what belongs to this screen alone (the calendar of a day). Sticks to the top. Bound to the /tg branch.

import { FileText, Map as MapIcon, Menu, MessageCircle, type LucideIcon } from "lucide-react"
import type { ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { H2 } from "@/components/ui/typography"
import { cn } from "@/lib/utils"
import { useTgMenu } from "./tg-shell.client"

export type TgSide = "chat" | "artifact" | "map"
export type TgSideWords = Record<TgSide, string> & { label: string }
const SIDES: { key: TgSide; Icon: LucideIcon }[] = [{ key: "chat", Icon: MessageCircle }, { key: "artifact", Icon: FileText }, { key: "map", Icon: MapIcon }]

/** `tabs` false — inside a branch of a talk: where the person is and the drawer, no sides. */
export function TgSides({ crumb, title, acts, value, onChange, words, tabs = true }: { crumb: string; title: string; acts?: ReactNode; value: TgSide; onChange: (s: TgSide) => void; words: TgSideWords; tabs?: boolean }) {
  const menu = useTgMenu()
  return (
    <div className="sticky top-0 z-10 bg-[color-mix(in_oklab,var(--tg-card)_45%,transparent)] px-3 pt-2 pb-2 backdrop-blur-md" data-block="tg-sides" data-tg-head="">
      <div className="overflow-hidden rounded-xl bg-[var(--tg-card)]" data-block="tg-sides-card">
        <div className={cn("flex min-h-11 items-center", tabs && "border-border/60 border-b")} data-block="tg-sides-where">
          <Button aria-label={menu.label} className="size-11 shrink-0 rounded-none" onClick={menu.open} size="icon" type="button" variant="ghost"><Menu aria-hidden className="size-5" /></Button>
          <H2 aria-level={1} className="line-clamp-2 min-w-0 flex-1 break-words py-1.5 pr-3 font-normal text-[length:var(--fs-body)] leading-tight md:text-[length:var(--fs-body)]" data-block="tg-sides-title" variant="ui">{crumb} › <span className="font-semibold">{title}</span></H2>
          {acts}
        </div>
        {tabs ? <Tabs className="p-1.5" data-block="tg-sides-tabs" onValueChange={(v) => onChange(v as TgSide)} value={value}>
          <TabsList aria-label={words.label} className="h-11 w-full gap-1 bg-transparent p-0">
            {SIDES.map(({ key, Icon }) => <TabsTrigger className="h-full gap-2 rounded-lg text-[length:var(--fs-body)] text-muted-foreground data-[state=active]:bg-primary/10 data-[state=active]:font-semibold data-[state=active]:text-primary data-[state=active]:shadow-none" key={key} value={key}><Icon aria-hidden className="size-[18px]" />{words[key]}</TabsTrigger>)}
          </TabsList>
        </Tabs> : null}
      </div>
    </div>
  )
}
