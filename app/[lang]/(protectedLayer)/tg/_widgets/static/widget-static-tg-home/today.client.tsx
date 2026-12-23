"use client"
// @local — «Сегодня» at the top of this element's Mini App home (core step 987-0; Roma, Telegram 2508, 2510, 2527, 2580: «добавь туда эти
// кнопки … Сегодня: план, дела, геохрон»; the mock approved 2538): one card of three tiles right above today's notices — «План» (the day
// by hours), «Дела» (what goes on), «Карта дня» (where and when to leave). Every tile opens its own screen of /tg. 984 (Roma, 2026-12-23,
// Telegram 3935): the head speaks of a day — another one is picked in the calendar beside it, and the tiles say what that day holds; a day
// that holds nothing offers to plan it in words.

import Link from "next/link"
import type { ReactNode } from "react"
import { MessageCirclePlus } from "lucide-react"
import { TgGroup } from "@/components/tg/tg-list"
import { TgRowView } from "@/components/tg/tg-row"
import { TILE, type TgTone } from "@/components/tg/tg-tone"
import { cn } from "@/lib/utils"
import { TgDayHead, useTgDay, type TgDayWords } from "../../../_components/tg-day.client"

export type TodayTile = { slug: string; media: ReactNode; tone: TgTone; title: string; hint: string }
/** What a day holds, one short line per tile; `null` — nothing is planned. */
export type DayFacts = Record<string, Record<string, string> | null>
type Words = TgDayWords & { empty: Record<string, string>; plan: string; planHint: string }

export function TgToday({ title, tiles, base, lang, days, words, chat }: { title: string; tiles: TodayTile[]; base: string; lang: string; days: DayFacts; words: Words; chat: string }) {
  const { day, today, pick } = useTgDay()
  const now = day === today
  const facts = days[day] ?? null
  return (
    <TgGroup head={<TgDayHead day={day} lang={lang} onPick={pick} planned={Object.keys(days).filter((d) => days[d])} today={today} todayWord={title} words={words} />}>
      <nav aria-label={title} className="grid grid-cols-3" data-block="tg-today">
        {tiles.map((t, i) => {
          const quiet = !now && !facts
          return (
            <Link
              className={cn("flex min-w-0 flex-col items-center gap-2 px-1 pt-4 pb-3.5 text-center active:bg-muted", i > 0 && "border-l border-border")}
              data-block="tg-today-tile"
              href={`${base}/${t.slug}`}
              key={t.slug}
            >
              <span className={cn("grid size-11 place-items-center rounded-xl text-(--tg-tile-fg)", TILE[t.tone], quiet && "opacity-40")} data-block="tg-today-icon">{t.media}</span>
              <span className={cn("max-w-full truncate text-[length:var(--fs-body)] font-semibold leading-tight", quiet && "text-muted-foreground")} data-block="tg-today-title">{t.title}</span>
              <span className="-mt-1 max-w-full truncate text-[length:var(--fs-small)] text-muted-foreground" data-block="tg-today-hint">{now ? t.hint : (facts?.[t.slug] ?? words.empty[t.slug])}</span>
            </Link>
          )
        })}
      </nav>
      {!now && !facts && day > today ? (
        <div className="border-t border-border" data-block="tg-today-empty">
          <TgRowView hint={words.planHint} href={chat} media={<MessageCirclePlus aria-hidden className="size-[18px]" />} title={words.plan} tone="blue" />
        </div>
      ) : null}
    </TgGroup>
  )
}
