// @local — the address of the place question's window, `tg/place/<ask id>?via=here|map|no` (core step 993-9): a screen with no folder of
// its own (`childRoute({ virtual })`, lib/branch-page.tsx), like `choice/<id>`. The shell is drawn at once with this language's words; the
// island asks the door `tg/api/place?ask=<id>` — the person's data is never prerendered into the page.

import type { VirtualScreen } from "@/lib/branch-page"
import { TgPlaceNew } from "./place.client"
import { placeNewUi } from "./ui.i18n"

/** The screen of `place/<id>`, or null — then the address is not this widget's. */
export function placeNewScreen(slug: string, lang: string): VirtualScreen | null {
  const [root, id, extra] = slug.split("/")
  if (root !== "place" || extra !== undefined || !/^[a-z0-9]{8,40}$/.test(id ?? "")) return null
  const ui = placeNewUi(lang)
  return { title: ui.title, draw: () => <TgPlaceNew id={id} lang={lang} ui={ui} /> }
}
