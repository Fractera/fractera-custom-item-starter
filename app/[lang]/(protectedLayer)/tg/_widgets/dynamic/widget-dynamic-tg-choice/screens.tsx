// @local — the address of a proposed matter's start window, `tg/choice/<proposal id>` (node step 972-2): a screen with no folder of its own
// (`childRoute({ virtual })`, lib/branch-page.tsx). The shell is drawn at once with the words of this language; the island asks the door
// `tg/api/choice` for the matter — the person's data is never prerendered into the page.

import type { VirtualScreen } from "@/lib/branch-page"
import { isId } from "@/lib/projects/threads.mjs"
import { TgChoice } from "./choice.client"
import { choiceUi } from "./ui.i18n"

/** The screen of `choice/<id>`, or null — then the address is not this widget's. */
export function choiceScreen(slug: string, lang: string): VirtualScreen | null {
  const [root, id, extra] = slug.split("/")
  if (root !== "choice" || extra !== undefined || !isId(id)) return null
  const ui = choiceUi(lang)
  return { title: ui.title, draw: () => <TgChoice id={id} lang={lang} ui={ui} /> }
}
