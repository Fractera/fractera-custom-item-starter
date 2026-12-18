// @local — «Сегодня» at the top of this element's Mini App home (core step 987-0; Roma, Telegram 2508, 2510, 2527, 2580: «добавь туда эти
// кнопки … Сегодня: план, дела, геохрон»; the mock approved 2538): one card of three tiles right above today's notices — «План» (the day
// by hours), «Дела» (what goes on now), «Геохрон» (the native planner of the day, quieter until it lives on the node). Every tile opens its
// own screen of /tg; the screens say «Скоро появится» until they are built. The same three items stand in the drawer (`_data/menu.json`).

import Link from "next/link"
import { TgGroup, TgIcon } from "@/components/tg/tg-list"
import { TILE, type TgTone } from "@/components/tg/tg-tone"
import { cn } from "@/lib/utils"

export type TodayTile = { slug: string; icon: string; tone: TgTone; title: string; hint: string; quiet?: boolean }

export function TgToday({ title, tiles, base }: { title: string; tiles: TodayTile[]; base: string }) {
  return (
    <TgGroup title={title}>
      <nav aria-label={title} className="grid grid-cols-3" data-block="tg-today">
        {tiles.map((t, i) => (
          <Link
            className={cn("flex min-w-0 flex-col items-center gap-2 px-1 pt-4 pb-3.5 text-center active:bg-muted", i > 0 && "border-l border-border")}
            data-block="tg-today-tile"
            href={`${base}/${t.slug}`}
            key={t.slug}
          >
            <span className={cn("grid size-11 place-items-center rounded-xl text-(--tg-tile-fg)", TILE[t.tone], t.quiet && "opacity-40")} data-block="tg-today-icon">
              <TgIcon className="size-6" name={t.icon} />
            </span>
            <span className={cn("max-w-full truncate text-[length:var(--fs-body)] font-semibold leading-tight", t.quiet && "text-muted-foreground")} data-block="tg-today-title">{t.title}</span>
            <span className="-mt-1 max-w-full truncate text-[length:var(--fs-small)] text-muted-foreground" data-block="tg-today-hint">{t.hint}</span>
          </Link>
        ))}
      </nav>
    </TgGroup>
  )
}
