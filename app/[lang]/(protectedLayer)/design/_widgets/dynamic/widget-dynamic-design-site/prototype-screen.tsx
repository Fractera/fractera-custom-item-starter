// @local — one prototype of the site's look `/design/site/<id>` (core step 950-3, screen S6): drawn at an address with no folder — the
// prototype itself lives in `prototypes/_pages/<id>/` (the agent writes it there), so a folder here would be its second copy.
import type { VirtualScreen } from "@/lib/branch-page"
import { DesignHead } from "../../../_components/design-head"
import { studioWords } from "../../../_libs/words.i18n"
import { PrototypeView } from "./prototype.client"

const ADDRESS = /^site\/([a-z0-9][a-z0-9-]{0,62})$/

/** The screen of `site/<prototype id>`, or null — then the address is not a prototype's. */
export function prototypeScreen(slug: string, lang: string): VirtualScreen | null {
  const id = ADDRESS.exec(slug)?.[1]
  if (!id) return null
  const w = studioWords(lang)
  return {
    title: id,
    draw: () => (
      <div className="flex flex-col gap-4" data-block="design-prototype">
        <DesignHead back={{ href: `/${lang}/design/site`, label: w.siteTitle }} title={id} />
        <PrototypeView id={id} lang={lang} />
      </div>
    ),
  }
}
