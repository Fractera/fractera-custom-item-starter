"use client"
// @local — the mailings of the ready rule `offers` (core step 1015; Roma, 2026-12-26, Telegram 4918–4936, the drawing «Открыли группу»): one phrase about all of them, then who and what, one line each. The mail reads them only when
// somebody looks: until its words come the subjects stand here, never an empty screen.
import { TgGroup } from "@/components/tg/tg-list.client"
import { TgRowView } from "@/components/tg/tg-row"
import { hourOf, type Offer } from "@/lib/mail/face"

export function Offers({ list, lang, day, phrase, reading, word }: { list: Offer[]; lang: string; day: string; phrase: string | null; reading: boolean; word: string }) {
  return (
    <>
      {reading || phrase ? <p aria-live="polite" className={reading ? "text-pretty px-1.5 text-[length:var(--fs-body)] text-muted-foreground leading-snug" : "text-pretty px-1.5 text-[length:var(--fs-body)] leading-snug"} data-block="mail-offers-phrase">{reading ? word : phrase}</p> : null}
      <TgGroup>
        {list.map((o, i) => (
          <div className="relative pl-3" data-block="mail-offer" data-unread={o.unread || undefined} key={o.id}>
            {o.unread ? <span aria-hidden className="absolute top-[19px] left-3 z-10 size-2 rounded-full bg-primary" /> : null}
            <TgRowView clamp divided={i > 0} hint={o.line || o.subject} href={o.thread ? `/${lang}/mail/letters/${o.thread}` : null} stamp={hourOf(o.at, day, lang)} title={o.from} />
          </div>
        ))}
      </TgGroup>
    </>
  )
}
