"use client"

import { useEffect, useState } from "react"
import { FoldHorizontal, Menu, UnfoldHorizontal, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { readPref, writePref } from "./shared-prefs"
import { socialIcon } from "./socials"

// ПЕРЕКЛЮЧАТЕЛИ ПОДВАЛА — ширина, соцсети на телефоне. Перенесено из сайта без изменения вида. Выбор ширины пишется в cookie проекта
// (`shared-prefs`, 285-2): сделанный на любой странице — на всех. Переключателя темы нет: тема одна, дневная (шаг ядра 1004).

const WIDTH_KEY = "fractera-app-width"

export function AppWidthToggle({ labels }: { labels: { wide: string; normal: string } }) {
  const [narrow, setNarrow] = useState(false)

  // 🔒 ВЫБОР ПРИМЕНЯЕТСЯ ЗАНОВО ПРИ МОНТИРОВАНИИ, А НЕ ТОЛЬКО СКРИПТОМ ДО ОТРИСОВКИ (285-7, измерено в браузере
  // владельца): на сайте атрибут, поставленный скриптом, пропадал — корень страницы перерисовывался, и ширина
  // возвращалась к обычной при cookie `narrow`; поэтому ширина применяется и при монтировании.
  useEffect(() => {
    const isNarrow = readPref(WIDTH_KEY) === "narrow" // заодно поднимает прежний выбор адреса в cookie проекта
    const el = document.documentElement
    if (isNarrow) el.setAttribute("data-app-width", "narrow")
    else el.removeAttribute("data-app-width")
    setNarrow(isNarrow)
  }, [])

  function toggle() {
    const next = !narrow
    const el = document.documentElement
    if (next) el.setAttribute("data-app-width", "narrow")
    else el.removeAttribute("data-app-width")
    writePref(WIDTH_KEY, next ? "narrow" : "normal")
    setNarrow(next)
  }

  const label = narrow ? labels.wide : labels.normal
  const Icon = narrow ? UnfoldHorizontal : FoldHorizontal
  return (
    <TooltipProvider delayDuration={300}>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button type="button" variant="ghost" size="icon" onClick={toggle} aria-label={label} aria-pressed={narrow} className="hidden md:inline-flex">
            <Icon />
          </Button>
        </TooltipTrigger>
        <TooltipContent>{label}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

export function FooterSocialDropdown({ socials, label }: { socials: { href: string; label: string; icon: string }[]; label: string }) {
  const [open, setOpen] = useState(false)
  if (socials.length === 0) return null

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" size="icon" aria-label={label}>
          {open ? <X size={16} /> : <Menu size={16} />}
        </Button>
      </PopoverTrigger>
      <PopoverContent side="top" align="end" sideOffset={8} className="w-auto min-w-44 p-1">
        {socials.map(({ href, label: name, icon }) => {
          const uploaded = /^(\/|https?:)/.test(icon)
          const Icon = socialIcon(uploaded ? undefined : icon)
          return (
            <a key={name} href={href} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2.5 rounded-sm px-3 py-2 text-sm text-foreground transition-colors hover:bg-muted">
              {uploaded ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={icon} alt="" aria-hidden className="size-4 shrink-0" />
              ) : (
                <Icon className="size-4 shrink-0" />
              )}
              <span>{name}</span>
            </a>
          )
        })}
      </PopoverContent>
    </Popover>
  )
}
