"use client"
// @local — one prototype of a design target (core steps 950-3, 950-8; S6): its two pictures (phone and computer — the shots the agent
// took, the door `/api/prototypes/<id>/shot`), the whole design, «Поправить» and the one blue «Утвердить этот дизайн».
// The site's look: the whole page is `prototypes/<id>`; the approve pins it by the element's design pass — its skill wins the open set
// and defends its title in the next one. A project file: the whole design is its artifact's page in Projects (the studio's door names
// it from this element's own tree); the approve names the set's winner — data, no build. Only a ready prototype is approved.

import { useEffect, useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { TgGroup, TgRows } from "@/components/tg/tg-list.client"
import { readStudio, studioAct } from "@/lib/design/studio"
import { studioWords } from "../_libs/words.i18n"

export function PrototypeView({ id, lang, target }: { id: string; lang: string; target: string }) {
  const w = studioWords(lang)
  const file = target !== "site"
  const [pressed, setPressed] = useState(false)
  const [whole, setWhole] = useState<string | null>(file ? null : `/${lang}/prototypes/${id}`)
  const [ready, setReady] = useState(!file)
  useEffect(() => {
    if (!file) return
    void readStudio(lang, target).then((r) => {
      const m = r.ok ? r.members.find((x) => x.prototype === id) : undefined
      setWhole(m?.page ?? null)
      setReady(m?.status === "ready")
    })
  }, [file, id, lang, target])
  const approve = async () => {
    setPressed(true)
    const r = await studioAct(lang, { act: "approve", target, prototype: id })
    setPressed(false)
    toast(r.ok ? (file ? w.approvedFile : w.approved) : String(r.error ?? r.reason ?? w.notReady))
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
          { icon: "external-link", tone: "blue", title: file ? w.openDesign : w.openWhole, href: whole },
          { icon: "pencil", tone: "gray", title: w.fix, hint: w.fixHint },
        ]} />
      </TgGroup>
      <Button className="h-12 w-full rounded-xl" disabled={pressed || !ready} onClick={() => void approve()}>{w.approve}</Button>
    </div>
  )
}
