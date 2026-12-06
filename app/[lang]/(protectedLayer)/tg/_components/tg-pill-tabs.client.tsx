"use client"
// @local — a strip of pill tabs of this element's Mini App (node step 917: the four orders of Projects, the mock approved in 4043; 918: the
// four circles of «Geo», 4103 and 4113): shadcn Tabs, the chosen tab wider with its long face, the others short (an icon, a short word).
// `onActivePress` — a press on the tab already chosen (Roma 4034); 918-5: whether it was chosen is read when the press BEGINS (pointer or
// Enter/Space) — Radix chooses a tab on mousedown, so the same press's click reached the re-rendered trigger as «already chosen».

import { type ReactNode, useRef } from "react"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"

export type TgPill<K extends string> = { key: K; label: string; short: ReactNode; long: ReactNode }

export function TgPillTabs<K extends string>({ items, value, onChange, label, onActivePress }: {
  items: TgPill<K>[]; value: K; onChange: (k: K) => void; label: string; onActivePress?: (k: K) => void
}) {
  const pressedOn = useRef<K | null>(null)
  return (
    <Tabs data-block="tg-pill-tabs" onValueChange={(v) => { const it = items.find((i) => i.key === v); if (it) onChange(it.key) }} value={value}>
      <TabsList aria-label={label} className="flex h-11 w-full gap-1">
        {items.map((it) => {
          const on = it.key === value
          return (
            <TabsTrigger aria-label={it.label} className={cn("h-full gap-1.5 transition-[flex-grow] duration-200 motion-reduce:transition-none", on ? "flex-[2.6]" : "flex-1")} key={it.key} onClick={() => { if (pressedOn.current === it.key) onActivePress?.(it.key); pressedOn.current = null }} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") pressedOn.current = on ? it.key : null }} onPointerDown={() => { pressedOn.current = on ? it.key : null }} value={it.key}>
              {on ? it.long : it.short}
            </TabsTrigger>
          )
        })}
      </TabsList>
    </Tabs>
  )
}
