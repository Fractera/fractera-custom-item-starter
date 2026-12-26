"use client"
// @local — letters as rows of a list (core step 1015, the agreed screens 8 and 22): whoever waits — by name, what they want and since when; one that was dealt with is the very thin card of every feed (core step 1016,
// `lib/chat/small-card.mjs`); a bill wears its own sign. A press opens the letter.
import { FileText, Mail } from "lucide-react"
import { ChatSmallView } from "@/_tools/chat/client/chat-small.client"
import { TgGroup } from "@/components/tg/tg-list.client"
import { TgRowView } from "@/components/tg/tg-row"
import { doneCard, hourOf, type Letter, linesOf } from "@/lib/mail/face"
import type { MailWords } from "../_libs/words.i18n"

const I = "size-[18px]"

export function LetterRow({ letter: l, lang, day, divided }: { letter: Letter; lang: string; day: string; divided?: boolean }) {
  const { title, hint } = linesOf(l, lang), waits = l.state === "wait_me" || l.state === "act", mine = l.state === "wait_them"
  return (
    <TgRowView divided={divided} hint={hint} href={`/${lang}/mail/letters/${l.id}`} media={l.amount && !waits ? <FileText aria-hidden className={I} /> : <Mail aria-hidden className={I} />} middle title={title} tone={waits ? "blue" : mine ? "orange" : l.amount ? "teal" : "gray"}>
      <span className="text-[length:var(--fs-small)] text-muted-foreground tabular-nums">{hourOf(l.at, day, lang)}</span>
    </TgRowView>
  )
}

/** What was dealt with: thin cards, one under another. */
export function DoneCards({ list, lang, title, words: w }: { list: Letter[]; lang: string; title: string; words: MailWords }) {
  return (
    <TgGroup title={title}>
      <div className="flex flex-col" data-block="mail-done">{list.map((l) => <ChatSmallView key={l.id} small={doneCard(l, { lang, answered: w.letters.answered, marked: w.letters.marked, href: `/${lang}/mail/letters/${l.id}` })} />)}</div>
    </TgGroup>
  )
}
