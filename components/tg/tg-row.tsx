// @part tg-row — one row of the Mini App's grouped lists (node step 821): a tile, the title and its quiet line, a value, a chevron, the
// hairline above it. Presentational only — no icon map, so a browser island (the agent card) draws the same row without shipping lucide's
// map. 950-3 (core): shared — the Mini App (`tg/`) and the design studio (`design/`) draw the same rows.

import Link from "@/components/tg/tg-link.client"
import type { ReactNode } from "react"
import { ChevronRight } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item"
import { cn } from "@/lib/utils"
import { TgMark } from "./tg-mark"
import { TILE, type TgTone } from "./tg-tone"

export type TgRowViewProps = {
  /** the icon, already drawn; none — a text row (the items of a direction) */
  media?: ReactNode
  /** 971-6: the media is a picture (a matter's drawn cover) — the tile crops it to its square, no tint */
  picture?: boolean
  /** 840-4: the tile's colour (the mock A–D) — a white glyph on it; none — the quiet grey tile */
  tone?: TgTone | null
  title: string
  hint?: string | null
  /** a short value on the right: a count, a date */
  aside?: string | null
  /** core step 1036-5 (the agreed screen 8): the hour of an entry on the right — as large as the title, bold, in the colour of the text */
  hour?: string | null
  /** core step 1036-5: by whose clock that hour lives, under the hint («оставлено по Владивостоку: 5 января, 14:00») */
  mark?: string | null
  /** 916: the status marks on the right, before the chevron (Roma, Telegram 4007) — the title never moves */
  marks?: ReactNode
  /** an inner address of the Mini App, or the site (`external`) */
  href?: string | null
  external?: boolean
  /** a row the element cannot open yet (the core builds it later) — named, never hidden */
  soon?: string | null
  /** the hairline above the row, under the text and never under the icon (Telegram's lists); the first row has none */
  divided?: boolean
  /** under the title and its line — a bar, a note */
  children?: ReactNode
  /** 912-2: a short value on the title's own line (a chat's date) — the line under it keeps the whole width */
  stamp?: string | null
  /** 912-2: a finished thing — quieter */
  dim?: boolean
  /** core step 993-11-4: a long title takes two lines at most (a proposal's words, up to 160 characters) */
  clamp?: boolean
  /** core step 1015 (the agreed groups of the mail): the title is a name and the line under it what that one says — the name in bold */
  strong?: boolean
  /** core step 996: a press in place, not an address (an area to choose, the window of a map) — a real button in the same look */
  onPress?: () => void
  /** core step 1015 (the agreed screens 3 and 8): a row of three lines — a title, its hint and an hour — has its tile in the middle, not at the first line */
  middle?: boolean
  /** one of several to choose from: is it the chosen one — its mark is the caller's (`marks`), and no chevron promises another screen */
  pressed?: boolean
}

export function TgRowView({ media, picture, tone, title, hint, aside, hour, mark, marks, href, external, soon, divided, children, stamp, dim, clamp, strong, middle, onPress, pressed }: TgRowViewProps) {
  const body = (
    <>
      {media ? <ItemMedia className={cn("size-9 rounded-[10px]", picture ? "bg-muted" : tone ? `${TILE[tone]} text-(--tg-tile-fg)` : "bg-muted text-foreground", middle && "group-has-[[data-slot=item-description]]/item:translate-y-0 group-has-[[data-slot=item-description]]/item:self-center")} variant={picture ? "image" : "default"}>{media}</ItemMedia> : null}
      <ItemContent className="min-w-0 gap-0.5">
        {stamp ? (
          <div className="flex min-w-0 items-baseline gap-3" data-block="tg-row-title-line">
            <ItemTitle className={cn("block min-w-0 flex-1 truncate text-[length:var(--fs-body)] leading-snug", strong && "font-semibold")}>{title}</ItemTitle>
            <span className="shrink-0 text-[length:var(--fs-small)] text-muted-foreground tabular-nums">{stamp}</span>
          </div>
        ) : <ItemTitle className={cn("text-[length:var(--fs-body)] leading-snug", clamp && "line-clamp-2", strong && "font-semibold")}>{title}</ItemTitle>}
        {hint ? <ItemDescription className="line-clamp-1 text-[length:var(--fs-small)]">{hint}</ItemDescription> : null}
        <TgMark text={mark} />
        {children}
      </ItemContent>
      <ItemActions className="gap-1.5 text-muted-foreground">
        {soon ? <Badge data-block="qbjpk" variant="secondary">{soon}</Badge> : null}
        {marks}
        {aside ? <span className="text-[length:var(--fs-small)] tabular-nums">{aside}</span> : null}
        {hour ? <span className="font-semibold text-[length:var(--fs-body)] text-foreground tabular-nums">{hour}</span> : null}
        {href || (onPress && pressed === undefined) ? <ChevronRight aria-hidden className="size-4 opacity-60" /> : null}
      </ItemActions>
    </>
  )
  const row = cn(
    "relative min-h-14 flex-nowrap gap-3 rounded-none px-4 py-2.5",
    dim && "opacity-60",
    divided && "before:pointer-events-none before:absolute before:top-0 before:right-0 before:h-px before:bg-border",
    divided && (media ? "before:left-16" : "before:left-4"),
  )
  if (onPress) {
    return (
      <Item asChild className={cn(row, "h-auto w-full justify-start whitespace-normal text-left font-normal hover:bg-muted/60 active:bg-muted")} size="sm">
        <Button aria-pressed={pressed} onClick={onPress} type="button" variant="ghost">{body}</Button>
      </Item>
    )
  }
  if (!href) return <Item className={cn(row, soon && "opacity-70")} size="sm">{body}</Item>
  return (
    <Item asChild className={cn(row, "hover:bg-muted/60 active:bg-muted")} size="sm">
      {external ? <a href={href}>{body}</a> : <Link href={href}>{body}</Link>}
    </Item>
  )
}
