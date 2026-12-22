"use client"
// @local — «Открыть настройки»: the one way back after Telegram refused this bot the place. An underlined link in Telegram's own link colour
// (Roma, 2026-12-22, Telegram 3837: «Кнопка открыть настройки здесь должна быть хотя бы как ссылка с нижним подчёркиванием» — a quiet button
// on the page read as plain text); its touch area is 44 px high. One for every screen that asks for the place: «Карты», «Geo», «Рядом».

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { openLocationSettings } from "./tg-location.client"

export function TgLocationSettings({ label, className }: { label: string; className?: string }) {
  return (
    <Button
      className={cn("relative h-auto p-0 text-[length:var(--fs-small)] font-semibold underline after:absolute after:-inset-x-2 after:-inset-y-3", className)}
      data-block="tg-location-settings"
      onClick={() => openLocationSettings()}
      type="button"
      variant="link"
    >
      {label}
    </Button>
  )
}
