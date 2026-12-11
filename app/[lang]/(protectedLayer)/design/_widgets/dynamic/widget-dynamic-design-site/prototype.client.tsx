"use client"
// @local — one prototype of the site's look (core step 950-3, S6): its two pictures (phone and computer, the shots the agent took — the
// door `/api/prototypes/<id>/shot`), the whole page, «Поправить» and the one blue «Утвердить этот дизайн» — the pin by the element's design
// pass; its skill wins the open set and defends its title in the next one.

import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { TgGroup, TgRows } from "@/components/tg/tg-list"
import { studioAct } from "../../../_libs/studio"
import { studioWords } from "../../../_libs/words.i18n"

export function PrototypeView({ id, lang }: { id: string; lang: string }) {
  const w = studioWords(lang)
  const [pressed, setPressed] = useState(false)
  const approve = async () => {
    setPressed(true)
    const r = await studioAct(lang, { act: "approve", target: "site", prototype: id })
    setPressed(false)
    toast(r.ok ? w.approved : String(r.error ?? r.reason ?? w.notReady))
  }
  const shot = (kind: "mobile" | "desktop") => `/api/prototypes/${encodeURIComponent(id)}/shot?kind=${kind}`
  return (
    <div className="flex flex-col gap-5 px-3 pb-10" data-block="design-prototype-view">
      <Tabs data-block="rw5lb" defaultValue="mobile">
        <TabsList className="w-full" data-block="design-prototype-tabs">
          <TabsTrigger value="mobile">{w.phone}</TabsTrigger>
          <TabsTrigger value="desktop">{w.computer}</TabsTrigger>
        </TabsList>
        {(["mobile", "desktop"] as const).map((k) => (
          <TabsContent data-block="rkktl" key={k} value={k}>
            <div className="overflow-hidden rounded-2xl bg-[var(--tg-card)]" data-block="design-prototype-shot">
              <img alt={id} className="block max-h-[60vh] w-full object-cover object-top" src={shot(k)} />
            </div>
          </TabsContent>
        ))}
      </Tabs>
      <TgGroup>
        <TgRows rows={[
          { icon: "external-link", tone: "blue", title: w.openWhole, href: `/${lang}/prototypes/${id}` },
          { icon: "pencil", tone: "gray", title: w.fix, hint: w.fixHint },
        ]} />
      </TgGroup>
      <Button className="h-12 w-full rounded-xl" disabled={pressed} onClick={() => void approve()}>{w.approve}</Button>
    </div>
  )
}
