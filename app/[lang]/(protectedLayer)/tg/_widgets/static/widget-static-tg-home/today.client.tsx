"use client"
// @local — «Сегодня» at the top of this element's Mini App home (core step 987-0; Roma, Telegram 2508, 2510, 2527, 2580: «добавь туда эти
// кнопки … Сегодня: план, дела, геохрон»; the mock approved 2538): one card of three tiles right above today's notices — «План» (the day
// by hours), «Дела» (what goes on), «Карта дня» (where and when to leave). Every tile opens its own screen of /tg. 984 (Roma, 2026-12-23,
// Telegram 3935): the head speaks of a day — another one is picked in the calendar beside it, and the tiles say what that day holds; a day
// ahead that holds nothing of theirs offers to plan it in words — the chat opens with that day in the bot's line. 1006-3: read by the day's
// one door, at the opening and when the person comes back; until it answers (or when it does not) a tile says what it is for.

import Link from "next/link"
import type { ReactNode } from "react"
import { MessageCirclePlus } from "lucide-react"
import { TgGroup } from "@/components/tg/tg-list"
import { TgRowView } from "@/components/tg/tg-row"
import { TILE, type TgTone } from "@/components/tg/tg-tone"
import { clockOf, daysFrom, dayWords } from "@/lib/day-words.mjs"
import { factsOf, minuteIn, spanOf } from "@/lib/day/shown.mjs"
import { cn } from "@/lib/utils"
import { TgDayHead, useTgDay } from "../../../_components/tg-day.client"
import type { TgDayUi } from "../../../_components/tg-day.i18n"
import { useDayData } from "../../../_components/tg-day-data.client"
import { toTgChat, useInsideTelegram } from "../../../_components/tg-to-chat.client"
import { fill, plural } from "../../../_libs/words"

export type TodayTile = { slug: "plan" | "deeds" | "geochron"; media: ReactNode; tone: TgTone; title: string; hint: string }

/** What the day says under each tile; `ahead` — how many days from today. */
function linesOf(f: ReturnType<typeof factsOf>, iso: string, ahead: number, lang: string, w: TgDayUi): Record<TodayTile["slug"], string> {
  const t = (at: number) => clockOf(minuteIn(at, spanOf(iso)))
  const plan = !f.own ? w.empty
    : f.next && ahead >= 0 ? (ahead ? fill(w.first, { t: t(f.next.from) }) : f.next.on ? fill(w.on, { t: t(f.next.to) }) : fill(w.then, { t: t(f.next.from) }))
    : ahead >= 0 && !f.timed && !f.done ? w.noTime
    : fill(w.closed, { n: f.done, of: f.own })
  return {
    plan,
    deeds: f.own ? plural(w.matters, f.own, lang) : f.itself ? plural(w.itself, f.itself, lang) : w.none,
    geochron: f.places ? plural(w.places, f.places, lang) : w.nowhere,
  }
}

export function TgToday({ title, tiles, base, lang, words }: { title: string; tiles: TodayTile[]; base: string; lang: string; words: TgDayUi }) {
  const { day, today, pick } = useTgDay()
  const { day: data, planned } = useDayData(lang, day)
  const inside = useInsideTelegram()
  const ahead = daysFrom(today, day)
  const facts = data ? factsOf(data, data.now) : null
  const lines = facts ? linesOf(facts, day, ahead, lang, words) : null
  const free = Boolean(facts && !facts.own)
  const quiet = free && ahead !== 0
  const plan = { hint: words.planHint, media: <MessageCirclePlus aria-hidden className="size-[18px]" />, title: words.plan, tone: "blue" as const }
  const toChat = () => void toTgChat(lang, { path: [tiles[0].title, dayWords(day, today, lang)], href: `${base}/plan`, ask: words.planAsk })
  return (
    <TgGroup head={<TgDayHead day={day} lang={lang} onPick={pick} planned={planned} today={today} todayWord={title} words={words} />}>
      <nav aria-label={title} className="grid grid-cols-3" data-block="tg-today" data-tg-day={facts ? "ready" : "wait"}>
        {tiles.map((t, i) => (
          <Link
            className={cn("flex min-w-0 flex-col items-center gap-2 px-1 pt-4 pb-3.5 text-center active:bg-muted", i > 0 && "border-l border-border")}
            data-block="tg-today-tile"
            href={`${base}/${t.slug}`}
            key={t.slug}
          >
            <span className={cn("grid size-11 place-items-center rounded-xl text-(--tg-tile-fg)", TILE[t.tone], quiet && "opacity-40")} data-block="tg-today-icon">{t.media}</span>
            <span className={cn("max-w-full truncate text-[length:var(--fs-body)] font-semibold leading-tight", quiet && "text-muted-foreground")} data-block="tg-today-title">{t.title}</span>
            <span className="-mt-1 max-w-full truncate text-[length:var(--fs-small)] text-muted-foreground" data-block="tg-today-hint">{lines?.[t.slug] ?? t.hint}</span>
          </Link>
        ))}
      </nav>
      {free && ahead > 0 ? (
        <div className="border-t border-border" data-block="tg-today-empty">
          {inside ? <TgRowView {...plan} onPress={toChat} /> : <TgRowView {...plan} href={`${base}/projects`} />}
        </div>
      ) : null}
    </TgGroup>
  )
}
