"use client"
// @local — the spare minutes added to every road: one press chooses and closes (core step 996-4). Bound to this widget.

import { Check } from "lucide-react"
import { AppDialog } from "@/components/dialog/app-dialog.client"
import type { AppDialogUi } from "@/components/dialog/app-dialog.i18n"
import { TgGroup } from "@/components/tg/tg-list.client"
import { TgRowView } from "@/components/tg/tg-row"
import { ROAD_SPARE } from "@/lib/maps/road-ends.mjs"
import { plural } from "../../../_libs/words"
import type { RoadUi } from "./ui.i18n"

type Props = { value: number; lang: string; ui: RoadUi; dialogUi: AppDialogUi; onPick: (n: number) => void; onClose: () => void }

export function SpareWindow({ value, lang, ui, dialogUi, onPick, onClose }: Props) {
  return (
    <AppDialog bodyClassName="px-4 pb-4" description={ui.eachHint} focusInside={false} onOpenChange={(open) => { if (!open) onClose() }} open title={ui.spareTitle} ui={dialogUi}>
      <TgGroup>
        {ROAD_SPARE.map((n, i) => <TgRowView divided={i > 0} key={n} marks={n === value ? <Check aria-label={ui.chosen} className="size-5 text-primary" /> : <span aria-hidden className="size-5" />} onPress={() => onPick(n)} pressed={n === value} title={n ? plural(ui.options, n, lang) : ui.none} />)}
      </TgGroup>
    </AppDialog>
  )
}
