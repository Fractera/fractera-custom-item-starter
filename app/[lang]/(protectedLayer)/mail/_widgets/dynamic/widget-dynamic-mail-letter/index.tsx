// @local — one letter and what to do with it (core step 1015, the agreed screen 9): the words from the server; the letter itself is asked by the island and stands in no page.
import { mailWords } from "../../../_libs/words.i18n"
import { LetterScreen } from "./letter.client"

export function Widget({ lang, id }: { lang: string; id: string }) {
  return <LetterScreen id={id} lang={lang} words={mailWords(lang)} />
}
