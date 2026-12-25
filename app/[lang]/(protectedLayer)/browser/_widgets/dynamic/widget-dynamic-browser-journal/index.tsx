// @local — the journal of the person's Chrome (core step 1012-2, a row of the agreed screen 4): the head from the server, the rest asks the door.
import { BrowserHead } from "../../../_components/browser-head"
import { browserWords } from "../../../_libs/words.i18n"
import { Journal } from "./journal.client"

export function Widget({ lang }: { lang: string }) {
  const w = browserWords(lang)
  return (
    <div className="flex flex-col pb-10" data-app-column="" data-block="browser-journal">
      <BrowserHead back={{ href: `/${lang}/browser`, label: w.back }} line={w.journalLine} title={w.journal.split(":")[0]} />
      <Journal lang={lang} words={w} />
    </div>
  )
}
