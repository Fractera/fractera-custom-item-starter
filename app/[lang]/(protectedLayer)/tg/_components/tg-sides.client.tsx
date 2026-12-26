"use client"
// @local — the head of a matter's screen and of a day's (core step 1011-11; Roma, 2026-12-24, Telegram 4285, 4293): the shared head with sides (`components/tg/tg-sides.client`) with this branch's drawer behind ☰ and
// its three sides — the talk, the artifact, the map. One head for both, because a day is a matter. Bound to the /tg branch.

import { FileText, Map as MapIcon, Menu, MessageCircle, type LucideIcon } from "lucide-react"
import type { ReactNode } from "react"
import { TgSidesHead } from "@/components/tg/tg-sides.client"
import { Button } from "@/components/ui/button"
import { useTgMenu } from "./tg-shell.client"

export type TgSide = "chat" | "artifact" | "map"
export type TgSideWords = Record<TgSide, string> & { label: string }
const SIDES: { key: TgSide; Icon: LucideIcon }[] = [{ key: "chat", Icon: MessageCircle }, { key: "artifact", Icon: FileText }, { key: "map", Icon: MapIcon }]

/** `tabs` false — inside a branch of a talk: where the person is and the drawer, no sides. */
export function TgSides({ crumb, title, acts, value, onChange, words, tabs = true }: { crumb: string; title: string; acts?: ReactNode; value: TgSide; onChange: (s: TgSide) => void; words: TgSideWords; tabs?: boolean }) {
  const menu = useTgMenu()
  return (
    <TgSidesHead
      acts={acts}
      crumb={crumb}
      label={words.label}
      menu={<Button aria-label={menu.label} className="size-11 shrink-0 rounded-none" onClick={menu.open} size="icon" type="button" variant="ghost"><Menu aria-hidden className="size-5" /></Button>}
      onChange={onChange}
      sides={tabs ? SIDES.map((s) => ({ ...s, label: words[s.key] })) : []}
      title={title}
      value={value}
    />
  )
}
