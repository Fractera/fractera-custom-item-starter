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

/** A letter of a group (the agreed drawings of the rules and of the mailings): a dot while it is not read, who in bold, what in one line, the hour at the right. */
export function GroupRow({ who, line, at, href, unread, lang, day, divided, address }: { who: string; line: string; at: number; href: string | null; unread: boolean; lang: string; day: string; divided: boolean; address: string }) {
  return (
    <div className="relative pl-3" data-block={address} data-unread={unread || undefined}>
      {unread ? <span aria-hidden className="absolute top-[19px] left-3 z-10 size-2 rounded-full bg-primary" /> : null}
      <TgRowView divided={divided} hint={line} href={href} stamp={hourOf(at, day, lang)} strong title={who} />
    </div>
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
