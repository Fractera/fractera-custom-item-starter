// @local — a project file's design screens with no folder of their own (core step 950-8; Roma 530: «дизайны проектов»):
// `/design/projects/<file>` — the file's open set and the sets before it (S5 for a file), `/design/projects/<file>/<prototype>` — one
// prototype (S6 for a file). Their addresses come from the data — the file's sets in this element's space and its artifacts in its
// Projects — so a folder per file would be a second copy of them. The islands are the studio's own, the same as the site's look.
import type { VirtualScreen } from "@/lib/branch-page"
import { DesignHead } from "../../../_components/design-head"
import { PrototypeView } from "../../../_components/prototype-view.client"
import { TargetSets } from "../../../_components/target-sets.client"
import { studioWords } from "../../../_libs/words.i18n"

const SET = /^projects\/([a-z0-9]{12,40})$/
const ONE = /^projects\/([a-z0-9]{12,40})\/([a-z0-9][a-z0-9-]{0,62})$/

/** The screen of `projects/<file id>` or `projects/<file id>/<prototype id>`, or null — then the address is not a file's. */
export function fileScreen(slug: string, lang: string): VirtualScreen | null {
  const w = studioWords(lang)
  const set = SET.exec(slug)
  if (set) {
    return {
      title: w.fileTitle,
      draw: () => (
        <div className="flex flex-col gap-4" data-block="design-file" data-app-column="">
          <DesignHead back={{ href: `/${lang}/design/projects`, label: w.projectsTitle }} line={w.fileLine} title={w.fileTitle} />
          <TargetSets lang={lang} target={`file:${set[1]}`} />
        </div>
      ),
    }
  }
  const one = ONE.exec(slug)
  if (!one) return null
  const [, file, id] = one
  return {
    title: id,
    draw: () => (
      <div className="flex flex-col gap-4" data-block="design-file-prototype" data-app-column="">
        <DesignHead back={{ href: `/${lang}/design/projects/${file}`, label: w.fileTitle }} title={id} />
        <PrototypeView id={id} lang={lang} target={`file:${file}`} />
      </div>
    ),
  }
}
