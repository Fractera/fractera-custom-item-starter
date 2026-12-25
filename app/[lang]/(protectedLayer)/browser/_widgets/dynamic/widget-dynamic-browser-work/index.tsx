// @local — «Работа в браузере» (core step 1012-2, the agreed screens 4 and 6): the head from the server, the rest asks the door.
import { BrowserHead } from "../../../_components/browser-head"
import { browserWords } from "../../../_libs/words.i18n"
import { Work } from "./work.client"

export function Widget({ lang }: { lang: string }) {
  const w = browserWords(lang)
  return (
    <div className="flex flex-col pb-10" data-app-column="" data-block="browser-work">
      <BrowserHead back={{ href: `/${lang}/tg`, label: w.back }} line={w.line} title={w.title} />
      <Work lang={lang} words={w} />
    </div>
  )
}
