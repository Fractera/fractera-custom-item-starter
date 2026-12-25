"use client"
// @local — what a person does with the matter under the needle (core step 1006-4): «Выполнить» — opens the form that asks first (1011-15), and only its «Подтвердить» closes it for this day by the day's door — and
// «В чат». «План» wears them at the bottom of its sheet, «Дела» in its card, «Карта дня» under an opened stop. A row with nothing to close (an agent's run) keeps the way alone.

import { CalendarDays, Check, MessageCircle } from "lucide-react"
import Link from "@/components/tg/tg-link.client"
import { type ReactNode, useState } from "react"
import { TILE } from "@/components/tg/tg-tone"
import { Button, buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { DayMatter } from "./matters"
import { doneWords, TgDoneForm } from "../../../_components/tg-done-form.client"
import { useStable } from "./stable.client"
import type { DayUi } from "./ui.i18n"

/** `asked` — the matter whose form stands open, `failed` — the one that did not close; `onAsk` — the key: opens the form or shuts it, closes nothing; `onDone` — the form's «Подтвердить». */
export type Acting = { busy: boolean; failed: string | null; asked: string | null; onAsk: (m: DayMatter) => void; onDone: (m: DayMatter) => void }
/** The one form of a screen: one matter at a time; confirmed on a closed one, it is taken back. */
export function useActing(done: (entry: string, back?: boolean) => Promise<boolean>): Acting {
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState<string | null>(null)
  const [asked, setAsked] = useState<string | null>(null)
  const onAsk = useStable((m: DayMatter) => { setFailed(null); setAsked((was) => (was === m.id || !m.entry ? null : m.id)) })
  const onDone = useStable((m: DayMatter) => {
    if (!m.entry) return
    setBusy(true)
    setFailed(null)
    void done(m.entry, m.done).then((ok) => { setBusy(false); if (ok) setAsked(null); else setFailed(m.id) })
  })
  return { busy, failed, asked, onAsk, onDone }
}

/** The form of a matter of the day. */
export function MatterForm({ matter, lang, words, busy, failed, onAsk, onDone }: Acting & { matter: DayMatter; lang: string; words: DayUi }) {
  return <TgDoneForm busy={busy} done={Boolean(matter.done)} doneAt={matter.doneAt} error={failed === matter.id ? words.notDone : null} lang={lang} onNo={() => onAsk(matter)} onYes={() => onDone(matter)} ui={words.form} when={matter.starts ? { at: new Date(matter.starts * 1000), hour: true } : null} />
}

/** `tight` — in a column of the thread: smaller words, the same height for a finger. */
export function MatterActs({ matter, words, lang, tight, ...acting }: Acting & { matter: DayMatter; words: DayUi; lang: string; tight?: boolean }) {
  const open = acting.asked === matter.id
  const size = cn("h-11", tight && "px-2 text-[length:var(--fs-small)]")
  return (
    <div className="flex flex-col gap-2" data-block="tg-day-acts" data-done={matter.done || undefined}>
      {/* the hour of a closed one needs its whole width on a narrow phone: the way to the chat gives in */}
      <div className={cn("grid gap-2", matter.entry && matter.done ? "grid-cols-[auto_minmax(0,1fr)]" : "grid-cols-2")} data-block="tg-day-acts-row">
        {matter.entry ? (
          // both open the same form (Roma, 25 December 2026, Telegram 4506): a thing to do says «Выполнить», a closed one — when it was closed
          <Button aria-expanded={open} className={cn(size, "gap-1.5 px-2 tabular-nums", matter.done && "text-(--tg-quiet) [&_svg]:text-(--tg-tile-green)")} onClick={() => acting.onAsk(matter)} variant={matter.done ? "ghost" : "secondary"}>
            <Check aria-hidden className="size-4" />{matter.done ? doneWords(matter.doneAt, lang, words.form) : words.do}
          </Button>
        ) : null}
        <Link className={cn(buttonVariants(), size, !matter.entry && "col-span-2")} href={matter.chat}>
          {matter.file ? <MessageCircle aria-hidden className="size-4" /> : <CalendarDays aria-hidden className="size-4" />}{matter.file ? words.chat : words.open}
        </Link>
      </div>
      {open ? <MatterForm {...acting} lang={lang} matter={matter} words={words} /> : null}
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
