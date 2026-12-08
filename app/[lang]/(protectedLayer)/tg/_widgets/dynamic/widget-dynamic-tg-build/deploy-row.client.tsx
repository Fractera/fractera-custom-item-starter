"use client"
// @local — the row «Развёртывание» of «Строительство» (core step 931; Roma's approved mock, card 6aef9b65: «на сайте … · ничего не ждёт»):
// the static hint first, then the build door's answer after hydration — since when the site stands and how many versions wait. One read,
// no polling; the screen /tg/deploy is where the person acts.

import { Rocket } from "lucide-react"
import { useEffect, useState } from "react"
import { TgRowView } from "../../../_components/tg-row"
import { readBuild, when } from "../../../_libs/build-door"
import { fill } from "../../../_libs/words"
import type { DeployRowUi } from "./build.i18n"

export function DeployRow({ lang, title, href, ui }: { lang: string; title: string; href: string; ui: DeployRowUi }) {
  const [hint, setHint] = useState(ui.hint)
  useEffect(() => {
    let live = true
    void readBuild(lang).then((r) => {
      if (!live || !r.ok) return
      const d = r.state.deploy
      const waiting = d.waiting.length + (d.uncommitted > 0 ? 1 : 0)
      const site = d.onSite?.deployedAt ? fill(ui.onSite, { t: when(d.onSite.deployedAt, lang) }) : null
      setHint([site, waiting ? fill(ui.waits, { n: waiting }) : ui.nothing].filter(Boolean).join(" · "))
    })
    return () => { live = false }
  }, [lang, ui])
  return <TgRowView divided hint={hint} href={href} media={<Rocket aria-hidden className="size-[18px]" />} title={title} tone="green" />
}
