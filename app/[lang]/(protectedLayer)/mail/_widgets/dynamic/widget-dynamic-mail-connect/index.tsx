// @local — «Подключить почту» (core step 1015, the agreed screens 5 and 6): the words from the server, the two steps are an island.
import { mailWords } from "../../../_libs/words.i18n"
import { Connect } from "./connect.client"

export function Widget({ lang }: { lang: string }) {
  return <Connect lang={lang} words={mailWords(lang)} />
}
