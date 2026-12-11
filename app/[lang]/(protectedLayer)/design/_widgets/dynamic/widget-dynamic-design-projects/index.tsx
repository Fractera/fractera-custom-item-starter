// @local — the designs of projects `/design/projects` (core step 950-3; Roma 530: «дизайны проектов»): the project files that have a set.
// A project's design is DATA — an artifact of its file (core steps 950-5, 950-8); this screen lists the files, each file's own set and
// prototypes are its screens without a folder (`file-screens.tsx`), the file keeps the artifacts.
import { DesignHead } from "../../../_components/design-head"
import { studioWords } from "../../../_libs/words.i18n"
import { ProjectSets } from "./projects.client"

export function Widget({ lang }: { lang: string }) {
  const w = studioWords(lang)
  return (
    <div className="flex flex-col gap-4" data-block="design-projects" data-app-column="">
      <DesignHead back={{ href: `/${lang}/design`, label: w.back }} line={w.projectsLine} title={w.projectsTitle} />
      <ProjectSets lang={lang} />
    </div>
  )
}
