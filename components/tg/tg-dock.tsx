// @part tg-dock — the panel pinned at the bottom of a Mini App screen: full width over the page's padding, above the phone's home line
// (Telegram's and the browser's), while everything above it scrolls. Born from the matter chat's field (core step 993-9; Roma, Telegram
// 3456: «контейнер для ввода своего текста должен быть прикреплён снизу стационарно тогда как верхние надписи должны прокручиваться»).
// The screen above it is a column of at least the phone's height (`flex min-h-dvh flex-col`), so a short screen keeps it at the bottom.

import type { ReactNode } from "react"

/** The classes of the dock — for a part that takes a class rather than children (the chat tool's `composerClassName`). */
export const TG_DOCK = "sticky bottom-0 z-10 -mx-3 mt-auto w-auto border-t border-border bg-[var(--tg-card)] px-3 pt-2.5 pb-[max(var(--tg-safe-area-inset-bottom,0px),env(safe-area-inset-bottom),0.875rem)]"

export function TgDock({ name, children }: { name: string; children: ReactNode }) {
  return <div className={`${TG_DOCK} flex flex-col gap-2.5`} data-block={`${name}-dock`}>{children}</div>
}
