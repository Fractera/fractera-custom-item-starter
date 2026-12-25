// @local — the helper that connects the browser (core step 1012-2, the agreed screens 7–9): the words from the server, the talk is an island.
import { browserWords } from "../../../_libs/words.i18n"
import { Connect } from "./connect.client"
import { connectUi } from "./ui.i18n"

export function Widget({ lang }: { lang: string }) {
  return <Connect lang={lang} ui={connectUi(lang)} workWord={browserWords(lang).title} />
}
