"use client"
// @local — the three numbers on top of every screen of the Mini App's Projects (node step 912-2; Roma, Telegram 3614: «везде на всю
// глубину верхняя вкладка которая показывает три цифры … вместо цифр вращаются индикаторы загрузки до сих пор данные не будут получены»):
// records under this place · the ones with a task in Cron · tasks today. Bound to this widget's islands; `TgPlaceNumbers` is the island
// of a section's or a group's screen, the level and the file draw `TgNumbers` with what their own door answered.

import { useEffect, useState } from "react"
import { Spinner } from "@/components/ui/spinner"
import type { Numbers } from "../../../_libs/threads"
import type { TreeUi } from "./ui.i18n"

/** The three cells; no numbers yet — a spinner in each, the labels already in place. */
export function TgNumbers({ numbers, ui }: { numbers: Numbers | null; ui: TreeUi["numbers"] }) {
  const cells: [number | undefined, string][] = [[numbers?.records, ui.records], [numbers?.withTasks, ui.withTasks], [numbers?.today, ui.today]]
  return (
    <div className="grid grid-cols-3 divide-x divide-border rounded-xl bg-[var(--tg-card)]" data-block="tg-numbers" data-tg-numbers={numbers ? "ready" : "loading"}>
      {cells.map(([n, label]) => (
        <div className="flex flex-col gap-1 px-3.5 py-3" data-block="tg-number" key={label}>
          <span className="flex h-[var(--fs-h2)] items-center font-sans font-semibold text-[length:var(--fs-h2)] leading-none tabular-nums" data-block="tg-number-value">
            {numbers ? n : <Spinner aria-label={ui.loading} className="size-5 text-muted-foreground" />}
          </span>
          <span className="text-[length:var(--fs-small)] text-muted-foreground leading-tight">{label}</span>
        </div>
      ))}
    </div>
  )
}

/** A section's or a group's numbers: asked of the tree's door after the screen is drawn; a silent door leaves the spinners. */
export function TgPlaceNumbers({ lang, at, ui }: { lang: string; at: string; ui: TreeUi["numbers"] }) {
  const [numbers, setNumbers] = useState<Numbers | null>(null)
  useEffect(() => {
    let live = true
    fetch(`/${lang}/tg/api/level?at=${encodeURIComponent(at)}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((j: { ok?: boolean; numbers?: Numbers }) => { if (live && j.ok && j.numbers) setNumbers(j.numbers) })
      .catch(() => null)
    return () => { live = false }
  }, [lang, at])
  return <TgNumbers numbers={numbers} ui={ui} />
}
