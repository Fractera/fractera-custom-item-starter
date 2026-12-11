"use client"
// @local — the row «Дизайн» of «Строительство» (core step 950-4; Roma's approved mock S1, card 511fdbc0: the third row, pink, «навыки для
// сравнения не выбраны»): the static hint first, then the studio's door after hydration — how many skills the open set holds and how many
// prototypes are ready, or the approved one. One read, no polling; the studio `/design` (its own branch, core step 950-2) is where the
// person acts.

import { Palette } from "lucide-react"
import { useEffect, useState } from "react"
import { TgRowView } from "@/components/tg/tg-row"
import { nameOfMark } from "@/lib/design/marks"
import { readStudio } from "@/lib/design/studio"
import { fill } from "../../../_libs/words"
import type { DesignRowUi } from "./build.i18n"

export function DesignRow({ lang, title, href, ui }: { lang: string; title: string; href: string; ui: DesignRowUi }) {
  const [hint, setHint] = useState(ui.hint)
  useEffect(() => {
    let live = true
    void readStudio(lang, "site").then((r) => {
      if (!live || !r.ok) return
      const n = r.set?.count ?? 0
      const ready = r.members.filter((m) => m.status === "ready").length
      const winner = nameOfMark(r.history.find((h) => h.winner)?.winner ?? null)
      setHint(n ? fill(ready ? ui.ready : ui.chosen, { n, r: ready }) : winner ? fill(ui.approved, { name: winner }) : ui.none)
    })
    return () => { live = false }
  }, [lang, ui])
  return <TgRowView divided hint={hint} href={href} media={<Palette aria-hidden className="size-[18px]" />} title={title} tone="pink" />
}
