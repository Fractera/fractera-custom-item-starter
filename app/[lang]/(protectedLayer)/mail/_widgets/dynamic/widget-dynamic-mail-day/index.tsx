// @local — «Почта за сегодня» (core step 1015, the agreed screens 7, 8, 10; Roma, 2026-12-26, Telegram 4750: a matter of one day like «План»): the server's half — the words and the first two questions, which leave with the first
// frame; the day itself is the island's.
import { earlyStart } from "@/lib/early-door.mjs"
import { mailWords } from "../../../_libs/words.i18n"
import { MailDayLazy } from "./lazy.client"
import { talkUi } from "./talk.i18n"

export function Widget({ lang }: { lang: string }) {
  const door = `/${lang}/mail/api/mail`
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: earlyStart([{ url: door }, { url: door, iso: true }]) }} />
      <MailDayLazy lang={lang} talk={talkUi(lang)} words={mailWords(lang)} />
    </>
  )
}
