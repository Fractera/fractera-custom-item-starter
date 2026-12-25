"use client"
// @local — the window of one place (core step 996-3): the point under the finger, its name, what it is to the person, who sees it, delete. The one
// blue button appears with the first change. A place somebody else opened to everyone is looked at and never changed. Bound to this widget.

import { Users } from "lucide-react"
import { useRef, useState } from "react"
import { AppDialog } from "@/components/dialog/app-dialog.client"
import type { AppDialogUi } from "@/components/dialog/app-dialog.i18n"
import { StreetMap } from "@/components/maps/street-map.client"
import { TgGroup } from "@/components/tg/tg-list.client"
import { TgRowView } from "@/components/tg/tg-row"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Small } from "@/components/ui/typography"
import { TgPillTabs } from "../../../_components/tg-pill-tabs.client"
import { type MapArea, type MyPlace, placesDoor } from "../../../_components/tg-places-door.client"
import type { PlacesUi } from "./ui.i18n"

type Props = { place: MyPlace; area: MapArea | null; alone: boolean; lang: string; ui: PlacesUi; dialogUi: AppDialogUi; onClose: () => void; onDone: () => void }
const BIG = "h-12 w-full rounded-xl text-[length:var(--fs-body)]"

export function PlaceWindow({ place, area, alone, lang, ui, dialogUi, onClose, onDone }: Props) {
  const [now, setNow] = useState(place)
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const [drawn, setDrawn] = useState(true)
  const turn = useRef(0)
  const changed = now.name.trim() !== place.name || now.kind !== place.kind || now.shared !== place.shared || now.lat !== place.lat || now.lon !== place.lon

  // the point moves at once, its address comes after it — only to the point still chosen
  const move = async (p: { lat: number; lon: number }) => {
    const my = ++turn.current
    setNow((n) => ({ ...n, ...p, address: null })); setAsking(true)
    const r = await placesDoor(lang, { do: "at", point: p })
    if (my !== turn.current) return
    setAsking(false)
    const f = r.found?.[0]
    if (f) setNow((n) => ({ ...n, address: [f.name, f.address].filter(Boolean).join(", ") }))
  }
  const act = async (body: object) => {
    setBusy(true); setFailed(false)
    const r = await placesDoor(lang, { id: place.id, ...body })
    if (r.ok) { onDone(); return }
    setBusy(false); setFailed(true)
  }

  return (
    <AppDialog
      bodyClassName="flex flex-col gap-4 px-4"
      description={asking ? ui.asking : now.address ?? undefined}
      focusInside={false}
      footer={place.mine ? (
        <div className="flex w-full flex-col gap-2.5" data-block="tg-place-window-acts">
          {changed ? <Button className={BIG} disabled={busy || !now.name.trim()} onClick={() => void act({ do: "change", name: now.name.trim(), kind: now.kind, shared: now.shared, lat: now.lat, lon: now.lon, address: now.address })}>{ui.save}</Button> : null}
          <Button className={BIG} disabled={busy} onClick={() => void act({ do: "drop" })} variant="secondary">{ui.drop}</Button>
        </div>
      ) : undefined}
      onOpenChange={(open) => { if (!open) onClose() }}
      open
      title={place.name}
      ui={dialogUi}
    >
      {area && drawn ? <StreetMap base={`/${lang}/tg/api/maps/picture`} box={area.box} className="h-64 w-full rounded-xl" eye={place} interactive label={place.name} lang={lang} onFail={() => setDrawn(false)} onTap={place.mine ? (p) => void move(p) : undefined} pins={[{ id: place.id, lat: now.lat, lon: now.lon, look: now.kind === "other" ? "place" : now.kind }]} sea={area.sea} zoom={15} /> : null}
      {place.mine ? (
        <>
          {area && drawn ? <Small data-block="plw1s">{ui.fix}</Small> : null}
          <Input aria-label={ui.name} className="h-11 rounded-[10px] text-base" onChange={(e) => setNow((n) => ({ ...n, name: e.target.value }))} placeholder={ui.name} value={now.name} />
          <TgPillTabs items={(["home", "work", "other"] as const).map((k) => ({ key: k, label: ui.kinds[k], short: ui.kinds[k], long: ui.kinds[k] }))} label={ui.what} onChange={(kind) => setNow((n) => ({ ...n, kind }))} value={now.kind} />
          {alone ? null : <TgGroup><TgRowView hint={ui.sharedHint} marks={<Switch aria-label={ui.shared} checked={now.shared} onCheckedChange={(shared) => setNow((n) => ({ ...n, shared }))} />} media={<Users aria-hidden className="size-[18px]" />} title={ui.shared} tone="indigo" /></TgGroup>}
          <Small className={failed ? "text-destructive" : undefined} data-block="plw2s">{failed ? ui.failed : ui.dropNote}</Small>
        </>
      ) : <Small data-block="plw3s">{ui.theirs}</Small>}
    </AppDialog>
  )
}
