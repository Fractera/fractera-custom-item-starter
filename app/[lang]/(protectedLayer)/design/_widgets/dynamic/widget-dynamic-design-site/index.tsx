// @local — the look of the site `/design/site` (core step 950-3, screen S5): the head, then the island of the open set and the history.
// The island is the studio's own (`_components/target-sets.client.tsx`) — the same one draws a project file's set (950-8).
import { DesignHead } from "../../../_components/design-head"
import { TargetSets } from "../../../_components/target-sets.client"
import { studioWords } from "../../../_libs/words.i18n"

export function Widget({ lang }: { lang: string }) {
  const w = studioWords(lang)
  return (
    <div className="flex flex-col gap-4" data-block="design-site" data-app-column="">
      <DesignHead back={{ href: `/${lang}/design`, label: w.back }} line={w.siteLine} title={w.siteTitle} />
      <TargetSets lang={lang} target="site" />
    </div>
  )
}
