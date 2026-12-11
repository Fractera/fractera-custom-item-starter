"use client"
// @local — the open set of the site's look and the sets before it (core step 950-3, S5; Roma: prototypes one by one — card 41c41759,
// plan D4): each member with its prototype's state, the champion first; «Собрать следующий» wakes the element's design pass for ONE
// prototype; a ready one opens its own screen. The earlier sets — who won and why.

import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { TgGroup, TgNote, TgRows, type TgRowProps } from "@/components/tg/tg-list"
import { nameOfMark } from "../../../_libs/marks"
import { readStudio, studioAct, type Member, type Studio } from "../../../_libs/studio"
import { studioWords } from "../../../_libs/words.i18n"

const TONE = { ready: "green", building: "orange", draft: "orange", waiting: "gray", missing: "red" } as const

export function SiteSets({ lang }: { lang: string }) {
  const w = studioWords(lang)
  const [s, setS] = useState<Studio | null>(null)
  const [error, setError] = useState("")
  const [pressed, setPressed] = useState(false)
  const read = useCallback(() => readStudio(lang, "site").then((r) => (r.ok ? setS(r) : setError(r.reason))), [lang])
  useEffect(() => { void read() }, [read])

  const row = (m: Member): TgRowProps => ({
    icon: "layout-template",
    tone: m.champion ? "purple" : TONE[m.status as keyof typeof TONE] ?? "gray",
    title: m.name,
    hint: m.champion ? w.status.champion : w.status[m.status] ?? m.status,
    href: m.prototype && m.status === "ready" ? `/${lang}/design/site/${m.prototype}` : null,
  })
  const waiting = (s?.members ?? []).some((m) => !m.champion && m.status === "waiting")
  const buildNext = async () => {
    setPressed(true)
    const r = await studioAct(lang, { act: "next", target: "site" })
    setPressed(false)
    toast(r.ok ? w.status.building : String(r.error ?? r.reason ?? ""))
    void read()
  }

  if (error) return <div data-block="bm26r" className="px-3"><TgNote>{w.failed(error)}</TgNote></div>
  if (!s) return <div data-block="zh1z2" className="px-3"><TgNote>{w.loading}</TgNote></div>
  return (
    <div className="flex flex-col gap-5 px-3 pb-10" data-block="design-site-sets">
      {s.set && s.members.length ? (
        <TgGroup aside={w.bar(s.set.count)} title={w.setGroup(s.set.id)}>
          <TgRows rows={s.members.map(row)} />
        </TgGroup>
      ) : (
        <TgGroup>
          <TgRows rows={[{ icon: "star", tone: "orange", title: w.noSet, href: `/${lang}/design/skills` }]} />
        </TgGroup>
      )}
      {s.set && s.members.length ? (
        <div className="flex flex-col gap-2" data-block="design-site-next">
          <Button className="h-12 w-full rounded-xl" disabled={pressed || s.busy || !waiting} onClick={() => void buildNext()}>{w.buildNext}</Button>
          {s.busy ? <p data-block="pgnl6" className="text-center text-[length:var(--fs-small)] text-muted-foreground">{w.busy}</p> : null}
        </div>
      ) : null}
      {s.history.length ? (
        <TgGroup title={w.history}>
          <TgRows rows={s.history.map((h) => ({ icon: "trophy", tone: h.winner ? "green" as const : "gray" as const, title: w.won(h.id, nameOfMark(h.winner)), hint: h.why }))} />
        </TgGroup>
      ) : null}
    </div>
  )
}
