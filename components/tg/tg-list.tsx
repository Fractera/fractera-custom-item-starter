// @part tg-list — the grouped list of this element's Telegram Mini App (node step 821): a quiet head over a card of rows, the look of
// Telegram's own settings the owner chose for the Pult's family (Telegram 429, 431, 438). Rows are shadcn Item, icons are lucide by name,
// colours are tokens (the page and card surfaces come from `[data-tg-app]` in styles/globals.css). 950-3 (core): shared by the Mini App
// and the design studio — any branch whose layout carries `data-tg-app`.
// 🔒 FOR SERVER FILES ONLY (core step 1013-2): this file knows every icon of lucide by name, 153 KB over the wire. ✗ 25 Dec 2026: 31 islands
// imported it for a group or a row, so every screen of the Mini App carried the whole set — a third of its scripts. An island takes the same
// names from `tg-list.client.tsx`, which knows only the icons the islands name (`components/tg/tg-icons.test.mjs` holds both).

import { icons, type LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { TgRowView, type TgRowViewProps } from "./tg-row"
import { toneOf } from "./tg-tone"

export { TgGroup, TgNote } from "./tg-group"

const pascal = (name: string) => name.split("-").map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join("")

/** A lucide icon by its kebab name (`folder-kanban`); an unknown name draws a circle. */
export function TgIcon({ name, className }: { name: string; className?: string }) {
  const I = (icons as Record<string, LucideIcon>)[pascal(name)] ?? icons.Circle
  return <I aria-hidden className={cn("size-[18px]", className)} />
}

export type TgRowProps = Omit<TgRowViewProps, "media" | "children" | "tone"> & {
  /** 840-4: the tile's colour; none — chosen by the icon's name */
  tone?: TgRowViewProps["tone"]
  /** a lucide icon by its kebab name; no icon — a text row (the items of a direction) */
  icon?: string | null
}

/** One row by an icon's name (a server screen); a browser island draws `TgRowView` with its own icon. */
export function TgRow({ icon, tone, ...rest }: TgRowProps) {
  return <TgRowView {...rest} media={icon ? <TgIcon name={icon} /> : null} tone={icon ? (tone ?? toneOf(icon)) : null} />
}

/** Rows with hairlines between them (each row draws the line above itself). */
export function TgRows({ rows }: { rows: TgRowProps[] }) {
  return rows.map((r, i) => <TgRow {...r} divided={i > 0} key={`${r.title}-${i}`} />)
}
