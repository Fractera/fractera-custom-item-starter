"use client"
// @local — the artifact of a day (core step 1011-11; Roma, 2026-12-24, Telegram 4293: «то самое бумажную форму где все собирается и отмечается в деле»): a sheet of paper with the day's steps — a tick opens the form that
// asks (1011-15), its «Подтвердить» closes the step by the day's own door, the name leads into the matter's chat. 🔒 Nothing of it is kept: it is drawn from the calendar at every reading, so it never tells an hour that has moved. Bound to this widget.

import { EmptyState } from "@/components/ui/empty-state"
import { clockOf } from "@/lib/day-words.mjs"
import { cn } from "@/lib/utils"
import type { DayTimeless } from "../../../_libs/day"
import { PAPER_QUIET, TgPaper, TgPaperPart, TgPaperRow } from "../../../_components/tg-paper.client"
import { fill } from "../../../_libs/words"
import { MatterForm, useActing } from "./acts.client"
import type { DayMatter } from "./matters"
import type { PlanUi } from "./plan.i18n"
import type { DayUi } from "./ui.i18n"

export function PlanSheet({ day, lang, matters, timeless, done, ui, words }: { day: string; lang: string; matters: DayMatter[]; timeless: DayTimeless[]; done: (entry: string, back?: boolean) => Promise<boolean>; ui: PlanUi["sheet"]; words: DayUi }) {
  const acting = useActing(done), { busy } = acting
  const own = matters.filter((m) => !m.itself), all = own.length + timeless.length, closed = own.filter((m) => m.done).length + timeless.filter((m) => m.done).length
  const [y, mo, d] = day.split("-").map(Number), long = new Intl.DateTimeFormat(lang, { weekday: "long", day: "numeric", month: "long" }).format(new Date(y, mo - 1, d))
  const hint = (m: DayMatter) => [m.movedTo ? fill(words.moved, { t: m.movedTo }) : `${clockOf(m.from)}${m.assumed ? "" : `–${clockOf(m.to % 1440)}`}`, m.place].filter(Boolean).join(" · ")
  return (
    <div className="flex flex-1 flex-col gap-3 px-3 pt-1 pb-10" data-block="tg-plan-sheet">
      <TgPaper line={all ? fill(ui.done, { n: closed, of: all }) : null} title={long}>
        {own.length ? (
          <TgPaperPart title={ui.byHour}>
            {own.map((m) => <TgPaperRow busy={busy} crossed={Boolean(m.done || m.movedTo)} done={Boolean(m.done)} form={acting.asked === m.id ? <MatterForm {...acting} lang={lang} matter={m} words={words} /> : null} hint={hint(m)} href={m.chat} key={m.id} mark={m.movedTo ? null : m.mark} onTick={m.entry && !m.movedTo ? () => acting.onAsk(m) : undefined} title={m.title} />)}
          </TgPaperPart>
        ) : null}
        {timeless.length ? <TgPaperPart title={ui.noTime}>{timeless.map((m) => <TgPaperRow done={m.done} hint={m.path} href={m.chat} key={m.id} title={m.title} />)}</TgPaperPart> : null}
        {all ? null : <EmptyState data-block="ps5em" hint={ui.free} title={ui.none} />}
      </TgPaper>
      {own.some((m) => m.entry) ? <p className={cn(PAPER_QUIET, "px-4")} data-block="ps6ft">{ui.foot}</p> : null}
    </div>
  )
}
