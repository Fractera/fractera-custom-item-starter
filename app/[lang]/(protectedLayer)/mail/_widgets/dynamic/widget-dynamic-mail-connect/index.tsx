// @local — «Подключение почты» (core step 1015; Roma, 2026-12-26, Telegram 4888, 4907): the words from the server, the steps are an island. The fifth step is the page of the rules.
import { connectWords } from "../../../_libs/connect.i18n"
import { mailWords } from "../../../_libs/words.i18n"
import { Connect } from "./connect.client"

export function Widget({ lang }: { lang: string }) {
  return <Connect lang={lang} steps={connectWords(lang)} words={mailWords(lang)} />
}
