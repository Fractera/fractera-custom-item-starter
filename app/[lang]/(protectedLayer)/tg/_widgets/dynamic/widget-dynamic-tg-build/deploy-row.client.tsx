"use client"
// @local — the row «Развёртывание» of «Строительство» (core step 931; Roma's approved mock, card 6aef9b65: «на сайте … · ничего не ждёт»):
// the static hint first, then the build door's answer after hydration — since when the site stands and how many versions wait. One read,
// no polling; the screen /tg/deploy is where the person acts.

import { Rocket } from "lucide-react"
import { useEffect, useState } from "react"
import { TgRowView } from "../../../_components/tg-row"
import { readBuild } from "../../../_libs/build-door"
import { fill } from "../../../_libs/words"
import type { DeployRowUi } from "./build.i18n"

const short = (iso: string, lang: string) => {
  const t = new Date(iso)
  if (Number.isNaN(t.getTime())) return iso
  return t.toDateString() === new Date().toDateString()
    ? t.toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit" })
    : t.toLocaleDateString(lang, { day: "numeric", month: "short" })
}

export function DeployRow({ lang, title, href, ui }: { lang: string; title: string; href: string; ui: DeployRowUi }) {
  const [hint, setHint] = useState(ui.hint)
  useEffect(() => {
    let live = true
    void readBuild(lang).then((r) => {
      if (!live || !r.ok) return
      const d = r.state.deploy
      const waiting = d.waiting.length + (d.uncommitted > 0 ? 1 : 0)
      // 390 px (eyes 02:08: «на сайте с 8 дек., 02:08 · ничего не…» was cut): today the hour alone, another day the date alone
      const site = d.onSite?.deployedAt ? fill(ui.onSite, { t: short(d.onSite.deployedAt, lang) }) : null
      setHint([site, waiting ? fill(ui.waits, { n: waiting }) : ui.nothing].filter(Boolean).join(" · "))
    })
    return () => { live = false }
  }, [lang, ui])
  return <TgRowView divided hint={hint} href={href} media={<Rocket aria-hidden className="size-[18px]" />} title={title} tone="green" />
}
