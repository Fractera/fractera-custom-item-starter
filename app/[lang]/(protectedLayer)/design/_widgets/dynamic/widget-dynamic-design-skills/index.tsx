// @local — the library of design skills `/design/skills` (core step 950-3, screens S3 and S4): the head, then the island that pages it.
import { DesignHead } from "../../../_components/design-head"
import { studioWords } from "../../../_libs/words.i18n"
import { Skills } from "./skills.client"

export function Widget({ lang }: { lang: string }) {
  const w = studioWords(lang)
  return (
    <div className="flex flex-col gap-4" data-block="design-skills" data-app-column="">
      <DesignHead back={{ href: `/${lang}/design`, label: w.back }} title={w.skillsTitle} />
      <Skills lang={lang} />
    </div>
  )
}
