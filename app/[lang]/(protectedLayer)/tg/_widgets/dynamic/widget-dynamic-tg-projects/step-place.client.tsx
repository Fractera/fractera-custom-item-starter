"use client"
// @local — a step's place in the Mini App's timeline (node step 917; Roma, Telegram 4030: «маленькую кнопку … показывать выбор карт …
// Если это нельзя получить то … сайт Google карты тоже приемлемо»). A Mini App cannot list the phone's map apps — Telegram gives it only
// `openLink` (core.telegram.org/bots/webapps), so «📍» offers two ways: Google Maps (its universal address opens the app when installed,
// else the site — developers.google.com/maps/documentation/urls) and «Прислать место в чат» — Telegram's own place in the chat, which its
// client opens in the phone's maps. `TgMarkPlace` — «Отметить место здесь» of an opened step: the person's point becomes its place.

import { MapPin } from "lucide-react"
import { useState } from "react"
import type { TimelineStep } from "@/_tools/thread-timeline/types/thread-timeline"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { currentPoint, googleMapsUrl, keepPoint, openOutside } from "../../../_components/tg-location.client"
import type { TreeUi } from "./ui.i18n"

export function TgStepMap({ step, lang, ui, inside }: { step: TimelineStep; lang: string; ui: TreeUi["map"]; inside: boolean }) {
  const [said, setSaid] = useState<string | null>(null)
  const p = step.place
  if (!p || p.lat === null || p.lon === null) return null
  const send = async () => {
    const r = await fetch(`/${lang}/tg/api/place`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind: "send", event: step.id }) }).catch(() => null)
    setSaid(r?.ok ? ui.sent : ui.failed)
  }
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button aria-label={ui.open} className="ml-auto h-7 gap-1 px-2 text-[length:var(--fs-small)]" data-block="tg-step-map" size="sm" variant="secondary">
            <MapPin aria-hidden className="size-3.5" />{ui.open}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" data-block="tg-step-map-menu">
          <DropdownMenuItem onSelect={() => openOutside(googleMapsUrl(p.lat as number, p.lon as number))}>{ui.google}</DropdownMenuItem>
          {inside ? <DropdownMenuItem onSelect={() => void send()}>{ui.toChat}</DropdownMenuItem> : null}
        </DropdownMenuContent>
      </DropdownMenu>
      {said ? <span className="text-[length:var(--fs-small)] text-primary" role="status">{said}</span> : null}
    </>
  )
}

/** «Отметить место здесь» — the person's point now becomes this step's own place; `onDone` reloads the timeline. */
export function TgMarkPlace({ step, lang, ui, onDone }: { step: TimelineStep; lang: string; ui: TreeUi["map"]; onDone: () => void }) {
  const [state, setState] = useState<"idle" | "busy" | "done" | "failed">("idle")
  const mark = async () => {
    setState("busy")
    const pt = await currentPoint()
    if (typeof pt === "string") { setState("failed"); return }
    const ok = await keepPoint(lang, pt, { kind: "mark", event: step.id })
    setState(ok ? "done" : "failed")
    if (ok) onDone()
  }
  return (
    <div className="flex flex-col gap-1.5" data-block="tg-step-mark">
      <Button className="w-full justify-start gap-2" disabled={state === "busy"} onClick={() => void mark()} size="sm" variant="secondary">
        <MapPin aria-hidden className="size-4" />{ui.mark}
      </Button>
      {state === "done" || state === "failed" ? <span className="text-[length:var(--fs-small)] text-muted-foreground" role="status">{state === "done" ? ui.marked : ui.markFailed}</span> : null}
    </div>
  )
}
