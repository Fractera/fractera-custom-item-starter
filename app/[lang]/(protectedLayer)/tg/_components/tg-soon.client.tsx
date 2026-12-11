"use client"
// @local — the window «Скоро» of this element's Mini App (core step 951; Roma, Telegram 591: «Нажать на кнопку добавить может выводить
// стандартные интерфейс с текстом скоро»; 602 — the gadgets and the texts). A row leads to `?soon=<id>`: the screen stays a link like every
// row, Telegram's Back closes the window, and nothing new is built for one word. The texts come from the server (`tg-soon.i18n.ts`).

import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { Suspense } from "react"
import { AppDialog } from "@/components/dialog/app-dialog.client"
import type { AppDialogUi } from "@/components/dialog/app-dialog.i18n"
import { Badge } from "@/components/ui/badge"
import { TgAddRow } from "./tg-add-row"
import type { TgSoonUi } from "./tg-soon.i18n"

function Window({ ui, dialogUi }: { ui: TgSoonUi; dialogUi: AppDialogUi }) {
  const id = useSearchParams().get("soon")
  const item = id ? ui.items[id] ?? null : null
  const router = useRouter()
  const path = usePathname()
  return (
    <AppDialog onOpenChange={(o) => { if (!o) router.replace(path, { scroll: false }) }} open={Boolean(item)} size="sm" title={item?.title ?? ""} ui={dialogUi}>
      {item ? (
        <div className="flex flex-col gap-3" data-block="tg-soon">
          <Badge data-block="gdkaj" className="w-fit" variant="secondary">{ui.soon}</Badge>
          {item.text.map((p, i) => <p data-block="iro6d" className={i ? "text-[length:var(--fs-small)] text-muted-foreground" : "text-[length:var(--fs-body)]"} key={p}>{p}</p>)}
        </div>
      ) : null}
    </AppDialog>
  )
}

export function TgSoon(props: { ui: TgSoonUi; dialogUi: AppDialogUi }) {
  return <Suspense fallback={null}><Window {...props} /></Suspense>
}

/** 951: «Добавить» of a kind of apps — the same row as every add in the Mini App (`tg-add-row`); it opens the window «Скоро» of that kind. */
export function TgSoonAdd({ id, label, divided }: { id: string; label: string; divided: boolean }) {
  const router = useRouter()
  const path = usePathname()
  return <TgAddRow data-tg-soon-add={id} divided={divided} label={label} onClick={() => router.replace(`${path}?soon=${id}`, { scroll: false })} />
}
