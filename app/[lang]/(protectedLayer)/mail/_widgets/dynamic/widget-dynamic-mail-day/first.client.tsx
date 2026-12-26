"use client"
// @local — «Почта подключена» (core step 1015, the agreed screen 7): the numbers of the first check from the day this element began — what code dropped, what is left, what matters — and two keys. While the letters are being read it says
// how far it is. The numbers are the mail's own, read at this very opening: nothing of them is kept in the talk.
import { Mail } from "lucide-react"
import { useState } from "react"
import { TgNotice } from "@/components/tg/tg-notice"
import { Button } from "@/components/ui/button"
import { dayWord, type MailFirst, type MailState } from "@/lib/mail/face"
import { fill } from "@/lib/words"
import { DigestSheet } from "../../../_components/digest-sheet.client"
import type { MailWords } from "../../../_libs/words.i18n"

const KEY = "h-11 rounded-[11px] text-[length:var(--fs-body)]"

export function FirstCheck({ lang, state, first, words: w, onLetters, onSettings }: { lang: string; state: MailState; first: MailFirst; words: MailWords; onLetters: () => void; onSettings: () => void }) {
  const [sheet, setSheet] = useState(false), f = w.first, day = dayWord(first.since, lang), about = state.box?.address ?? w.title
  if (!first.ended) return <TgNotice Icon={Mail} about={about} text={fill(f.going, { day, done: first.done, total: first.total })} title={f.reading} tone="ask" />
  const hour = new Intl.DateTimeFormat(lang, { hour: "2-digit", minute: "2-digit" }).format(new Date(first.ended * 1000))
  return (
    <>
      <TgNotice
        Icon={Mail}
        about={about}
        aside={hour}
        rows={[{ label: f.mailings, value: String(first.mailings) }, { label: f.notices, value: String(first.notices) }, { label: f.rest, value: String(first.rest) }, { label: f.important, value: String(first.important) }]}
        text={fill(f.line, { day, n: first.letters })}
        title={f.title}
        tone="done"
      >
        <Button className={KEY} onClick={onLetters} type="button">{f.show}</Button>
        <Button className={KEY} onClick={() => setSheet(true)} type="button" variant="secondary">{f.when}</Button>
      </TgNotice>
      {state.settings ? <DigestSheet lang={lang} onOpenChange={setSheet} onSaved={onSettings} open={sheet} settings={state.settings} words={w} /> : null}
    </>
  )
}
