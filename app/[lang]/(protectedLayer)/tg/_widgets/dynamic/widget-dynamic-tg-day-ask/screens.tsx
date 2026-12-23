// @local — the address of the day's question, `tg/day/<id>[?to=<hour>]` (core step 1009): a screen with no folder of its own (`childRoute({ virtual })`,
// lib/branch-page.tsx), like `choice/<id>`. The shell is drawn at once with this language's words; the island asks the door `tg/api/day-ask` — the
// person's day is never prerendered into the page.

import type { VirtualScreen } from "@/lib/branch-page"
import { isDayAsk } from "@/lib/day/asks.mjs"
import { TgDayAsk } from "./ask.client"
import { dayAskUi } from "./ui.i18n"

/** The screen of `day/<id>`, or null — then the address is not this widget's. */
export function dayAskScreen(slug: string, lang: string): VirtualScreen | null {
  const [root, id, extra] = slug.split("/")
  if (root !== "day" || extra !== undefined || !isDayAsk(id)) return null
  const ui = dayAskUi(lang)
  return { title: ui.title, draw: () => <TgDayAsk id={id} lang={lang} ui={ui} /> }
}
