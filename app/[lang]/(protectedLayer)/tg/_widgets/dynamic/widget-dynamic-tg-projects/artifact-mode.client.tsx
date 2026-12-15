"use client"
// @local — what an artifact is NOW, in colour beside its title (node step 972-6; Roma, 2026-12-15, Telegram 1509: «в артефакт сложно понять
// в каком я нахожусь в режиме в приватном или в публичную добавь бейдж пусть он явно подсвечивает цветной зелёный публичный оранжевый
// приватный»). The head is drawn by the server, the panel's press happens in the island under it: this provider holds the one truth of
// both, so the badge turns the moment the press worked and never says what the page no longer is. It is a sign, not a control — the
// panel's third button changes the mode. The colours are the Mini App's own tiles, the same green and orange as the marks of Projects,
// with dark words (7.5:1 and 7.9:1; white ones would stay under 3:1).

import { Globe, Lock } from "lucide-react"
import { createContext, type ReactNode, useContext, useMemo, useState } from "react"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import type { TreeUi } from "./ui.i18n"

/** true — public, false — private, null — not known yet (the server could not read it): no badge until the island knows. */
type Mode = boolean | null
const ModeContext = createContext<{ open: Mode; set: (open: boolean) => void }>({ open: null, set: () => {} })
export const useArtifactMode = () => useContext(ModeContext)

export function TgArtifactMode({ initial, children }: { initial: Mode; children: ReactNode }) {
  const [open, set] = useState<Mode>(initial)
  const value = useMemo(() => ({ open, set }), [open])
  return <ModeContext value={value}>{children}</ModeContext>
}

export function TgArtifactBadge({ ui }: { ui: TreeUi["artifact"] }) {
  const { open } = useArtifactMode()
  if (open === null) return null
  return (
    <Badge
      className={cn("h-7 gap-1.5 px-2.5 text-[length:var(--fs-small)] font-semibold text-(--tg-tile-ink) transition-colors duration-200 [&>svg]:size-3.5", open ? "bg-(--tg-tile-green)" : "bg-(--tg-tile-orange)")}
      data-block="tg-artifact-mode"
      data-tg-artifact-mode={open ? "public" : "private"}
      role="status"
    >
      {open ? <Globe aria-hidden /> : <Lock aria-hidden />}
      {open ? ui.isPublic : ui.isPrivate}
    </Badge>
  )
}
