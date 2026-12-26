"use client"
// @local — the themes of «Проекты» as a strip under the head, the same on the list of everything and inside every theme (core step 1017; Roma, 2026-12-26, Telegram 4823: «хочу вверху кнопки в контейнере с горизонтальной
// прокруткой активная тема пусть подсвечивается выделенные рамкой … ограничить их в 10 символов и…»). It scrolls sideways, never the page; the open theme is framed and stands in sight.
import { useLayoutEffect, useRef } from "react"
import Link from "@/components/tg/tg-link.client"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export type Theme = { href: string; title: string; label: string }

export function TgThemes({ themes, active, label }: { themes: Theme[]; active: string; label: string }) {
  const strip = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const box = strip.current, on = box?.querySelector<HTMLElement>("[aria-current]")
    if (box && on) box.scrollLeft = on.offsetLeft - (box.clientWidth - on.offsetWidth) / 2
  }, [active])
  return (
    <nav aria-label={label} className="relative flex shrink-0 gap-2 overflow-x-auto overscroll-x-contain px-3 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" data-block="tg-themes" ref={strip}>
      {themes.map((t) => (
        <Link
          aria-current={t.href === active ? "page" : undefined}
          aria-label={t.title}
          className={cn(buttonVariants({ variant: "secondary" }), "h-10 shrink-0 rounded-xl bg-[var(--tg-card)] px-4 text-[length:var(--fs-body)]", t.href === active && "font-semibold text-primary ring-2 ring-primary")}
          href={t.href}
          key={t.href}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  )
}
