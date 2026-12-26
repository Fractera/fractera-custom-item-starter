"use client"
// @local — the mailings of the ready rule `offers` (core step 1015; Roma, 2026-12-26, Telegram 4918–4936, the drawing «Открыли группу»): one phrase about all of them, then who and what, one line each. The mail reads them only when
// somebody looks: until its words come the subjects stand here, never an empty screen.
import { TgGroup } from "@/components/tg/tg-list.client"
import type { Offer } from "@/lib/mail/face"
import { GroupRow } from "../../../_components/letter-rows.client"

export function Offers({ list, lang, day, phrase, reading, word }: { list: Offer[]; lang: string; day: string; phrase: string | null; reading: boolean; word: string }) {
  return (
    <>
      {reading || phrase ? <p aria-live="polite" className={reading ? "text-pretty px-1.5 text-[length:var(--fs-body)] text-muted-foreground leading-snug" : "text-pretty px-1.5 text-[length:var(--fs-body)] leading-snug"} data-block="mail-offers-phrase">{reading ? word : /[.!?…]$/.test(phrase ?? "") ? phrase : `${phrase}.`}</p> : null}
      <TgGroup>
        {list.map((o, i) => (
          <GroupRow at={o.at} address="mail-offer" day={day} divided={i > 0} href={o.thread ? `/${lang}/mail/letters/${o.thread}` : null} key={o.id} lang={lang} line={o.line || o.subject} unread={o.unread === true} who={o.from} />
        ))}
      </TgGroup>
    </>
  )
}
