"use client"
// @local — what a person does with the matter under the needle (core step 1006-4): «Выполнено» — closes it for this day by the day's door — and
// «В чат». «План» wears them at the bottom of its sheet, «Дела» in its card, «Карта дня» under an opened stop. A row with nothing to close (an agent's run) keeps the way alone.

import { CalendarDays, Check, MessageCircle } from "lucide-react"
import Link from "next/link"
import { type ReactNode, useState } from "react"
import { TILE } from "@/components/tg/tg-tone"
import { Button, buttonVariants } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"
import type { DayMatter } from "./matters"
import { useStable } from "./stable.client"
import type { DayUi } from "./ui.i18n"

/** `failed` — the matter that did not close. */
export type Acting = { busy: boolean; failed: string | null; onDone: (m: DayMatter) => void }
/** «Выполнено» of a screen: one at a time; the tick of the sheet, touched again, is taken back. */
export function useActing(done: (entry: string, back?: boolean) => Promise<boolean>): Acting {
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState<string | null>(null)
  const onDone = useStable((m: DayMatter) => {
    if (!m.entry) return
    setBusy(true)
    setFailed(null)
    void done(m.entry, m.done).then((ok) => { setBusy(false); if (!ok) setFailed(m.id) })
  })
  return { busy, failed, onDone }
}

/** `tight` — in a column of the thread: smaller words, the same height for a finger. */
export function MatterActs({ matter, words, busy, failed, onDone, tight }: Acting & { matter: DayMatter; words: DayUi; tight?: boolean }) {
  const size = cn("h-11", tight && "px-2 text-[length:var(--fs-small)]")
  return (
    <div className="flex flex-col gap-2" data-block="tg-day-acts" data-done={matter.done || undefined}>
      {failed === matter.id ? <p data-block="s8cq4" className="text-[length:var(--fs-small)] text-destructive" role="alert">{words.notDone}</p> : null}
      <div className="grid grid-cols-2 gap-2" data-block="tg-day-acts-row">
        {matter.entry && matter.done ? (
          // a state, not a key (Roma, 24 December 2026, Telegram 4350): there is nothing to press; the tick of the day's sheet is where it is taken back
          <p className="flex h-11 items-center justify-center gap-2 text-[length:var(--fs-body)] text-(--tg-quiet) [&_svg]:text-(--tg-tile-green)" data-block="tg-day-acts-done"><Check aria-hidden className="size-4" />{words.done}</p>
        ) : matter.entry ? (
          <Button className={size} disabled={busy} onClick={() => onDone(matter)} variant="secondary">
            {busy ? <Spinner className="size-4" /> : <Check aria-hidden className="size-4" />}{words.do}
          </Button>
        ) : null}
        <Link className={cn(buttonVariants(), size, !matter.entry && "col-span-2")} href={matter.chat}>
          {matter.file ? <MessageCircle aria-hidden className="size-4" /> : <CalendarDays aria-hidden className="size-4" />}{matter.file ? words.chat : words.open}
        </Link>
      </div>
    </div>
  )
}

/** Where a matter lives and where it happens: the group gives way first, the matter's own name and its place stay readable. */
export function MatterPath({ path, place }: { path: string; place?: string }) {
  const [group, ...rest] = path.split(" › ")
  const tail = [rest.join(" › "), place].filter(Boolean).join(" · ")
  return (
    <span className="flex min-w-0 text-[length:var(--fs-small)] text-(--tg-quiet)" data-block="tg-day-path">
      <span className="min-w-0 truncate">{group}</span>
      {tail ? <span className="max-w-full shrink-0 truncate whitespace-pre">{group ? (rest.length ? " › " : " · ") : ""}{tail}</span> : null}
    </span>
  )
}

/** The matter's sign — its drawn cover, else its group's icon on the group's colour. `icons` come drawn from the server, by name. */
export function MatterSign({ matter, icons, lang }: { matter: DayMatter; icons: Record<string, ReactNode>; lang: string }) {
  if (matter.cover) {
    return (
      <span className="size-14 shrink-0 overflow-hidden rounded-xl bg-muted" data-block="tg-moment-cover">
        {/* eslint-disable-next-line @next/next/no-img-element -- the person's own picture behind the Mini App's locked door */}
        <img alt="" className="size-full object-cover" decoding="async" draggable={false} src={`/${lang}/tg/api/artifact?media=${encodeURIComponent(matter.cover)}`} />
      </span>
    )
  }
  return <span aria-hidden className={cn("grid size-14 shrink-0 place-items-center rounded-xl text-(--tg-tile-fg) [&>svg]:size-7", TILE[matter.tone])} data-block="tg-moment-cover">{icons[matter.icon ?? ""] ?? <CalendarDays />}</span>
}
