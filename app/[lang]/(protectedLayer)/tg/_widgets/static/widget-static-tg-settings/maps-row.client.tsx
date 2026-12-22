"use client"
// @local — the row «Карты» of «Настройки» (core step 996, part 1; the still 3707): its quiet line says what is loaded. It reads only the kept
// list — the engine of the maps is never woken for a line. Bound to this widget.

import { Map as MapIcon } from "lucide-react"
import { useEffect, useState } from "react"
import { TgRowView } from "@/components/tg/tg-row"
import { sizeWords } from "@/lib/maps/words.mjs"
import { fill, type Plural, plural } from "../../../_libs/words"

type Kept = { name: string; state: string; bytes: number | null }
export type MapsRowUi = { title: string; hint: string; none: string; loading: string; many: Plural; line: string }

export function TgMapsRow({ lang, ui }: { lang: string; ui: MapsRowUi }) {
  const [hint, setHint] = useState(ui.hint)
  useEffect(() => {
    let gone = false
    fetch(`/${lang}/tg/api/maps?kept=1`, { cache: "no-store" }).then((r) => r.json()).then((d: { areas?: Kept[] }) => {
      if (gone || !d.areas) return
      const coming = d.areas.find((a) => a.state === "loading")
      const ready = d.areas.filter((a) => a.state === "ready")
      if (coming) return setHint(fill(ui.loading, { name: coming.name }))
      if (!ready.length) return setHint(ui.none)
      setHint(fill(ui.line, { maps: ready.length === 1 ? ready[0].name : plural(ui.many, ready.length, lang), size: sizeWords(ready.reduce((n, a) => n + (a.bytes ?? 0), 0), lang) ?? "" }))
    }).catch(() => { /* the line stays what it was: the row still opens its screen */ })
    return () => { gone = true }
  }, [lang, ui])
  return <TgRowView divided hint={hint} href={`/${lang}/tg/maps`} media={<MapIcon aria-hidden className="size-[18px]" />} title={ui.title} tone="green" />
}
