// @local — the studio's home `/design` (core step 950-3, screen S2): the head and the two routes; the counts come from the island.
import { DesignHead } from "../../../_components/design-head"
import { studioWords } from "../../../_libs/words.i18n"
import { Hub } from "./hub.client"

export function Widget({ lang }: { lang: string }) {
  const w = studioWords(lang)
  return (
    <div className="flex flex-col gap-5 pb-10" data-block="design-hub" data-app-column="">
      <DesignHead line={w.line} title={w.title} />
      <Hub lang={lang} />
    </div>
  )
}
