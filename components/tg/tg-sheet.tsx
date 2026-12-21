// @part tg-sheet — the one-message window of the Mini App: a sheet at the bottom of the phone that draws its own head
// (core step 993-9: the start window of a matter `choice/<id>` and «Новое место» `place/<id>` share it — check:parts-dup).
// `data-tg-head`: the window draws its own head (the place and ✕), so the Mini App's bar hides and the sheet fits the phone.

import type { ReactNode } from "react"

export function TgSheet({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col justify-end" data-block={`${name}-screen`} data-app-column="" data-tg-head="">
      <div className="flex flex-col gap-4 rounded-t-2xl bg-[var(--tg-card)] px-4 pt-3 pb-8 shadow-[0_-1px_0_var(--border)]" data-block={`${name}-sheet`}>{children}</div>
    </div>
  )
}
