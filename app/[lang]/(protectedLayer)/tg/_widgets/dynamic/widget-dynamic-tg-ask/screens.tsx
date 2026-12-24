// @local — the address of the planner's question, `tg/ask/<id>[?v=<number of the button>]` (core step 1011-6): a screen with no folder of its own, like `day/<id>`. The shell is drawn at once with this
// language's words; the island asks the door `tg/api/ask` — a person's matter is never prerendered into the page.

import type { VirtualScreen } from "@/lib/branch-page"
import { TgAsk } from "./ask.client"
import { askUi } from "./ui.i18n"

/** The screen of `ask/<id>`, or null — then the address is not this widget's. */
export function askScreen(slug: string, lang: string): VirtualScreen | null {
  const [root, id, extra] = slug.split("/")
  if (root !== "ask" || extra !== undefined || !/^[a-z0-9]{8,40}$/.test(id ?? "")) return null
  const ui = askUi(lang)
  return { title: ui.title, draw: () => <TgAsk id={id} lang={lang} ui={ui} /> }
}
