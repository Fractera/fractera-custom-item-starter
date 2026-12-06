"use client"
// @local — the home's «Geo» line (node step 918; the mock approved in 4113: «5 напоминаний · ближайшее в 120 м»): how many reminders by place
// wait and, while one does, how far the nearest is — one GET of the place door and the point the opening already took (silent, never a
// prompt; reused for two minutes by `tg-location.client`). Bound to the /tg branch.

import { useEffect, useState } from "react"
import { ItemDescription } from "@/components/ui/item"
import { distanceM, far } from "@/lib/projects/geo.mjs"
import { fill, plural, type Plural } from "../_libs/words"
import { currentPoint } from "./tg-location.client"

export type TgGeoHintUi = { idle: string; none: string; count: Plural; nearest: string }

export function TgGeoHint({ lang, ui }: { lang: string; ui: TgGeoHintUi }) {
  const [text, setText] = useState(ui.idle)
  useEffect(() => {
    let live = true
    fetch(`/${lang}/tg/api/place?list=1`, { cache: "no-store" })
      .then((r) => r.json())
      .then(async (j: { ok?: boolean; list?: { lat: number; lon: number }[] }) => {
        if (!live || !j.ok || !Array.isArray(j.list)) return
        if (!j.list.length) { setText(ui.none); return }
        const head = plural(ui.count, j.list.length, lang)
        setText(head)
        const p = await currentPoint({ silent: true })
        if (!live || typeof p === "string") return
        setText(`${head} · ${fill(ui.nearest, { d: far(Math.min(...j.list.map((r) => distanceM(p, r))), lang) })}`)
      })
      .catch(() => null)
    return () => { live = false }
  }, [lang, ui])
  return <ItemDescription className="line-clamp-1 text-[length:var(--fs-small)]" data-block="tg-geo-hint">{text}</ItemDescription>
}
