// @local — the look of the site `/design/site` (core step 950-3, screen S5): the head, then the island of the open set and the history.
import { DesignHead } from "../../../_components/design-head"
import { studioWords } from "../../../_libs/words.i18n"
import { SiteSets } from "./site.client"

export function Widget({ lang }: { lang: string }) {
  const w = studioWords(lang)
  return (
    <div className="flex flex-col gap-4" data-block="design-site" data-app-column="">
      <DesignHead back={{ href: `/${lang}/design`, label: w.back }} line={w.siteLine} title={w.siteTitle} />
      <SiteSets lang={lang} />
    </div>
  )
}
