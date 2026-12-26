"use client"
// @part tg-sides — the head of a screen with sides (core step 1011-11; Roma, 2026-12-24, Telegram 4285, 4293: «каждое дело именно тут имеет переключатель»): where the person is, the way into the branch's menu,
// the sides of one thing — its talk and what stands beside it. A matter and a day have three, the mail of a day has two (1015). `menu` — the branch's own button, `acts` — what belongs to this screen alone (the
// calendar of a day); no `sides` — inside a branch of a talk: where the person is, and the menu. Sticks to the top.

import type { LucideIcon } from "lucide-react"
import type { ReactNode } from "react"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { H2 } from "@/components/ui/typography"
import { cn } from "@/lib/utils"

export type TgSideTab<K extends string> = { key: K; label: string; Icon: LucideIcon }

export function TgSidesHead<K extends string>({ crumb, title, menu, acts, sides, label, value, onChange }: { crumb: string; title: string; menu: ReactNode; acts?: ReactNode; sides: TgSideTab<K>[]; label: string; value: K; onChange: (s: K) => void }) {
  const tabs = sides.length > 0
  return (
    <div className="sticky top-0 z-10 bg-[color-mix(in_oklab,var(--tg-card)_45%,transparent)] px-3 pt-2 pb-2 backdrop-blur-md" data-block="tg-sides" data-tg-head="">
      <div className="overflow-hidden rounded-xl bg-[var(--tg-card)]" data-block="tg-sides-card">
        <div className={cn("flex min-h-11 items-center", tabs && "border-border/60 border-b")} data-block="tg-sides-where">
          {menu}
          <H2 aria-level={1} className="line-clamp-2 min-w-0 flex-1 break-words py-1.5 pr-3 font-normal text-[length:var(--fs-body)] leading-tight md:text-[length:var(--fs-body)]" data-block="tg-sides-title" variant="ui">{crumb} › <span className="font-semibold">{title}</span></H2>
          {acts}
        </div>
        {tabs ? <Tabs className="p-1.5" data-block="tg-sides-tabs" onValueChange={(v) => { const s = sides.find((x) => x.key === v); if (s) onChange(s.key) }} value={value}>
          <TabsList aria-label={label} className="h-11 w-full gap-1 bg-transparent p-0">
            {sides.map(({ key, label: name, Icon }) => <TabsTrigger className="h-full gap-2 rounded-lg text-[length:var(--fs-body)] text-muted-foreground data-[state=active]:bg-primary/10 data-[state=active]:font-semibold data-[state=active]:text-primary data-[state=active]:shadow-none" key={key} value={key}><Icon aria-hidden className="size-[18px]" />{name}</TabsTrigger>)}
          </TabsList>
        </Tabs> : null}
      </div>
    </div>
  )
}
