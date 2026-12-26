"use client"
// @local — «Письма» of a day (core step 1015, the agreed screen 8): first whoever waits for the person, then what was dealt with — thin cards, — then what needs no answer, mailings as one row, and the way to the whole mail by topic.
import { Archive, Ban, ChevronRight } from "lucide-react"
import Link from "@/components/tg/tg-link.client"
import { TgGroup } from "@/components/tg/tg-list.client"
import { TgRowView } from "@/components/tg/tg-row"
import { TG_SETTING } from "@/components/tg/tg-settings.client"
import { TgStateLine } from "@/components/tg/tg-state-line"
import { EmptyState } from "@/components/ui/empty-state"
import { Progress } from "@/components/ui/progress"
import { dayWord, type MailDay, type MailState, reasonOf } from "@/lib/mail/face"
import { cn } from "@/lib/utils"
import { fill, plural } from "@/lib/words"
import { DoneCards, LetterRow } from "../../../_components/letter-rows.client"
import { MailGone } from "../../../_components/mail-gone.client"
import type { MailWords } from "../../../_libs/words.i18n"
import { DayWait } from "./wait"

const I = "size-[18px]"

export function DayLetters({ state, data, day, today, lang, words: w, onAgain }: { state: MailState; data: MailDay | null | undefined; day: string; today: string; lang: string; words: MailWords; onAgain: () => void }) {
  const l = w.letters, reason = reasonOf(state), first = state.first
  if (data === undefined) return <DayWait />
  const head = (
    <>
      {reason ? (
        <Link className={cn(TG_SETTING, "flex items-center gap-2 px-3.5 py-3 active:bg-muted")} data-block="mail-day-reason" href={`/${lang}/mail/why`}><TgStateLine dot={reason.code === "off_by_you" ? "gray" : "orange"} text={reason.why} title={reason.title} /><ChevronRight aria-hidden className="size-4 text-muted-foreground opacity-60" /></Link>
      ) : null}
      {state.state === "first_pass" && first ? (
        <div className={cn(TG_SETTING, "flex flex-col gap-2.5 px-3.5 py-3")} data-block="mail-day-reading" role="status"><p className="text-[length:var(--fs-small)] tabular-nums" data-block="mldl1">{fill(l.reading, { done: first.done, total: first.total })}</p><Progress value={first.total ? Math.round((first.done / first.total) * 100) : 0} /></div>
      ) : null}
    </>
  )
  if (!data) return <div className="flex flex-col gap-3 px-3 pt-4" data-block="mail-day-letters">{head}<MailGone absent={false} onAgain={onAgain} words={w} /></div>
  const quiet = data.quiet.mailings + data.quiet.notices + data.quiet.closed, more = (n?: number) => (n ? <p className="px-4 text-[length:var(--fs-small)] text-muted-foreground" data-block="mail-day-more">{fill(l.more, { n })}</p> : null)
  const none = !data.waiting.length && !data.done.length && !data.rest.length && !quiet, title = (words: string, n: number) => `${words} · ${n}`
  const topics = <TgGroup><TgRowView hint={fill(l.topicsLine, { day: dayWord(data.since, lang), n: plural(l.count, data.total, lang) })} href={`/${lang}/mail/topics`} media={<Archive aria-hidden className={I} />} title={l.topics} tone="indigo" /></TgGroup>
  return (
    <div className="flex flex-col gap-5 px-3 pt-4 pb-10" data-block="mail-day-letters" data-waiting={data.waiting.length}>
      {head}
      {none ? <EmptyState data-block="mldl2" hint={day === today ? l.empty.text : l.emptyPast.text} title={day === today ? l.empty.title : l.emptyPast.title} /> : null}
      {data.waiting.length ? <TgGroup foot={more(data.more?.waiting)} title={title(l.waits, data.waiting.length + (data.more?.waiting ?? 0))}>{data.waiting.map((x, i) => <LetterRow day={day} divided={i > 0} key={x.id} lang={lang} letter={x} />)}</TgGroup> : null}
      {data.done.length ? <DoneCards lang={lang} list={data.done} title={title(l.done, data.done.length + (data.more?.done ?? 0))} words={w} /> : null}
      {data.rest.length || quiet ? (
        <TgGroup foot={more(data.more?.rest)} title={title(l.rest, data.rest.length + (data.more?.rest ?? 0) + quiet)}>
          {data.rest.map((x, i) => <LetterRow day={day} divided={i > 0} key={x.id} lang={lang} letter={x} />)}
          {quiet ? <TgRowView divided={data.rest.length > 0} hint={plural(l.count, quiet, lang)} media={<Ban aria-hidden className={I} />} title={l.quiet} tone="gray" /> : null}
        </TgGroup>
      ) : null}
      {topics}
    </div>
  )
}
