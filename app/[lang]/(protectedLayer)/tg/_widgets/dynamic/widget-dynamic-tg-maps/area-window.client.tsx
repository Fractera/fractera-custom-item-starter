"use client"
// @local — the window of one map (core step 996): the area under the fingers, its weight and date, and the one act it can take now — delete,
// stop, load again. One press deletes: nothing is lost for good, and the window says so. Bound to this widget.

import { useState } from "react"
import { AppDialog } from "@/components/dialog/app-dialog.client"
import type { AppDialogUi } from "@/components/dialog/app-dialog.i18n"
import { StreetMap } from "@/components/maps/street-map.client"
import { Button } from "@/components/ui/button"
import { Small } from "@/components/ui/typography"
import { sizeWords } from "@/lib/maps/words.mjs"
import { fill } from "../../../_libs/words"
import type { Area } from "./door.client"
import type { MapsUi } from "./ui.i18n"
import { seaOf, stateLine } from "./views.client"

type Props = { area: Area; lang: string; ui: MapsUi; dialogUi: AppDialogUi; busy: boolean; error: string | null; onClose: () => void; onDrop: () => void; onAgain: () => void }

export function AreaWindow({ area, lang, ui, dialogUi, busy, error, onClose, onDrop, onAgain }: Props) {
  const [drawn, setDrawn] = useState(true)
  const loading = area.state === "loading"
  const line = loading ? `${area.percent} %` : [area.state === "ready" ? sizeWords(area.bytes, lang) : null, stateLine(area, { lang, ui })].filter(Boolean).join(" · ")
  return (
    <AppDialog
      bodyClassName="flex flex-col gap-4 px-4"
      description={line}
      focusInside={false}
      footer={
        <div className="flex w-full flex-col gap-2.5" data-block="tg-maps-window-acts">
          {area.state === "failed" || area.state === "gone" ? <Button className="h-12 w-full rounded-xl text-[length:var(--fs-body)]" disabled={busy} onClick={onAgain}>{ui.again}</Button> : null}
          <Button className="h-12 w-full rounded-xl text-[length:var(--fs-body)]" disabled={busy} onClick={onDrop} variant={loading ? "secondary" : "destructive"}>{loading ? ui.stop : ui.drop}</Button>
        </div>
      }
      onOpenChange={(open) => { if (!open) onClose() }}
      open
      title={area.name}
      ui={dialogUi}
    >
      {area.state === "ready" && drawn ? <StreetMap base={`/${lang}/tg/api/maps/picture`} box={area.box} className="aspect-square w-full rounded-xl" eye={area.eye} interactive label={fill(ui.mapOf, { name: area.name })} lang={lang} onFail={() => setDrawn(false)} sea={seaOf(area)} /> : null}
      <Small className={error ? "text-destructive" : undefined} data-block="mpw1s">{error ?? (loading ? ui.stopNote : ui.dropNote)}</Small>
    </AppDialog>
  )
}
