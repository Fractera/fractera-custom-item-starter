"use client"
// @part tg-list-client — `tg-list` for the islands (core step 1013-2): the same group, row, note and icon by name, but only the icons the islands name — a
// name missing here draws a circle, and `tg-icons.test.mjs` refuses it before the build. A server file takes `tg-list.tsx`.
import { BadgeCheck, BookOpen, Circle, Download, ExternalLink, FileText, GitBranch, GitCommitHorizontal, Github, Globe, KeyRound, LayoutTemplate, Link, Lock, type LucideIcon, MapPin, Palette, Pencil, Rocket, Star, Trophy, Undo2, Upload } from "lucide-react"
import { cn } from "@/lib/utils"
import type { TgRowProps } from "./tg-list"
import { TgRowView } from "./tg-row"
import { toneOf } from "./tg-tone"

export { TgGroup, TgNote } from "./tg-group"
export type { TgRowProps } from "./tg-list"

const ICONS: Record<string, LucideIcon> = {
  "badge-check": BadgeCheck, "book-open": BookOpen, "download": Download, "external-link": ExternalLink, "file-text": FileText, "git-branch": GitBranch,
  "git-commit-horizontal": GitCommitHorizontal, "github": Github, "globe": Globe, "key-round": KeyRound, "layout-template": LayoutTemplate, "link": Link,
  "lock": Lock, "map-pin": MapPin, "palette": Palette, "pencil": Pencil, "rocket": Rocket, "star": Star, "trophy": Trophy, "undo-2": Undo2, "upload": Upload,
}

export function TgIcon({ name, className }: { name: string; className?: string }) {
  const I = ICONS[name] ?? Circle
  return <I aria-hidden className={cn("size-[18px]", className)} />
}

export function TgRow({ icon, tone, ...rest }: TgRowProps) {
  return <TgRowView {...rest} media={icon ? <TgIcon name={icon} /> : null} tone={icon ? (tone ?? toneOf(icon)) : null} />
}

export function TgRows({ rows }: { rows: TgRowProps[] }) {
  return rows.map((r, i) => <TgRow {...r} divided={i > 0} key={`${r.title}-${i}`} />)
}
