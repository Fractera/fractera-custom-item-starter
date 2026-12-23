"use client"
// @local — «План»: what the person has at this minute (core step 984; Roma, 2026-12-18, Telegram 2508–2538, the mock agreed; 2026-12-23,
// 3945: one cycle with «Дела» and «Карта дня»): the matter under the needle and its three faces — its talk, its artifact, its map. The dial
// above changes the matter, a face stays the same while the dial runs. `beside` — how many more run at this minute: the way to «Дела». 1006-4: a
// face the matter has not is quiet; where nothing stands under the needle the sheet says how long the person is free and what comes next.

import { ChevronRight, Coffee, FileText, Map as MapIcon, MessageCircle, type LucideIcon } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"
import { TgRowView } from "@/components/tg/tg-row"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Eyebrow, H2 } from "@/components/ui/typography"
import { clockOf } from "@/lib/day-words.mjs"
import type { DayTimeless } from "../../../_libs/day"
import { type Acting, MatterActs, MatterPath, MatterSign } from "./acts.client"
import type { DayMatter } from "./matters"
import type { DayUi } from "./ui.i18n"

export type Face = "chat" | "artifact" | "map"
const FACES: { key: Face; icon: LucideIcon }[] = [{ key: "chat", icon: MessageCircle }, { key: "artifact", icon: FileText }, { key: "map", icon: MapIcon }]
const SHEET = "flex min-h-0 flex-1 flex-col gap-4 rounded-t-2xl bg-[var(--tg-card)] px-4 pt-4 shadow-[0_-1px_0_var(--border)]"

/** `has` — the faces of the matter under the needle; none — nothing stands there. */
export function FaceTabs({ value, has, onChange, words }: { value: Face | null; has: Face[]; onChange: (f: Face) => void; words: DayUi["faces"] }) {
  return (
    <Tabs className="shrink-0 px-3" data-block="tg-moment-faces" onValueChange={(v) => onChange(v as Face)} value={value ?? ""}>
      <TabsList aria-label={words.label} className="h-11 w-full">
        {FACES.map(({ key, icon: Icon }) => <TabsTrigger className="h-full flex-1 gap-1.5" disabled={!has.includes(key)} key={key} value={key}><Icon aria-hidden className="size-4" />{words[key]}</TabsTrigger>)}
      </TabsList>
    </Tabs>
  )
}

type Beside = { count: number; href: string; onGo: () => void }
/** How many more run at this minute — the way to «Дела», at the same minute. */
function More({ beside, words }: { beside: Beside; words: DayUi }) {
  if (!beside.count) return null
  return (
    <Link aria-label={words.besideHere.replace("{n}", String(beside.count))} className="flex h-11 shrink-0 items-center px-1" data-block="tg-moment-beside" href={beside.href} onClick={beside.onGo}>
      <Badge data-block="vzsu4" className="border-0 bg-(--tg-tile-blue)/12 px-2 font-semibold text-[color-mix(in_oklab,var(--tg-tile-blue)_72%,var(--foreground))] text-[length:var(--fs-small)] tabular-nums">+{beside.count}</Badge>
    </Link>
  )
}

export function MomentSheet({ matter, icons, lang, beside, words, children, ...acting }: Acting & { matter: DayMatter; icons: Record<string, ReactNode>; lang: string; beside: Beside; words: DayUi; children: ReactNode }) {
  return (
    <div className={SHEET} data-block="tg-moment">
      <div className="flex items-center gap-3" data-block="tg-moment-head">
        <MatterSign icons={icons} lang={lang} matter={matter} />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5" data-block="tg-moment-title">
          <H2 data-block="c030v" className="line-clamp-2 text-[length:var(--fs-h4)] leading-tight md:text-[length:var(--fs-h4)]" variant="ui">{matter.title}</H2>
          <MatterPath path={matter.path} />
        </div>
        <More beside={beside} words={words} />
      </div>
      {children}
      <div className="-mx-4 sticky bottom-0 z-20 mt-auto shrink-0 border-border border-t bg-[var(--tg-card)] px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]" data-block="tg-moment-acts">
        <MatterActs {...acting} matter={matter} words={words} />
      </div>
    </div>
  )
}

/** Nothing under the needle: free until the next one, and the matters of this day that have no minute; `offer` — a day with nothing of the
 *  person's: the way to plan it. */
export function FreeSheet({ next, timeless, beside, words, onGo, offer }: { next: DayMatter | null; timeless: DayTimeless[]; beside: Beside; words: DayUi; onGo: (m: number) => void; offer: ReactNode }) {
  return (
    <div className={`${SHEET} pb-10`} data-block="tg-moment" data-free="">
      <div className="flex items-center gap-3" data-block="tg-moment-head">
        <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-xl bg-muted text-(--tg-quiet)"><Coffee className="size-7" /></span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5" data-block="tg-moment-title">
          <H2 data-block="o2rnq" className="text-[length:var(--fs-h4)] leading-tight md:text-[length:var(--fs-h4)]" variant="ui">{words.free}</H2>
          <span className="truncate text-[length:var(--fs-small)] text-(--tg-quiet) tabular-nums">{next ? words.until.replace("{t}", clockOf(next.leave ?? next.from)) : words.freeHint}</span>
        </div>
        <More beside={beside} words={words} />
      </div>
      {next ? (
        <Button className="h-auto min-h-14 w-full justify-start gap-3 whitespace-normal rounded-xl px-4 py-2.5 text-left font-normal" data-block="tg-moment-next" onClick={() => onGo(next.from)} variant="secondary">
          <span className="font-semibold tabular-nums">{clockOf(next.from)}</span>
          <span className="flex min-w-0 flex-1 flex-col"><span className="truncate font-medium">{next.title}</span><MatterPath path={next.path} place={next.place} /></span>
          <ChevronRight aria-hidden className="size-4 shrink-0 text-(--tg-quiet)" />
        </Button>
      ) : offer}
      {timeless.length ? (
        <section className="flex flex-col gap-1" data-block="tg-moment-timeless">
          <Eyebrow data-block="adr3e" className="text-muted-foreground tracking-wider">{words.timelessTitle}</Eyebrow>
          <TimelessRows list={timeless} />
        </section>
      ) : null}
    </div>
  )
}

/** The matters of a day with no minute, each a way to its chat. */
export function TimelessRows({ list }: { list: DayTimeless[] }) {
  return <div className="-mx-4" data-block="tg-day-timeless-rows">{list.map((m, i) => <TgRowView dim={m.done} divided={i > 0} hint={m.path} href={m.chat} key={m.id} title={m.title} />)}</div>
}
