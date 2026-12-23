// @local — the address of «Дорога», `tg/maps/road` (core step 996-4; it opens from «Карты»): a screen with no folder of its own
// (`childRoute({ virtual })`, lib/branch-page.tsx).

import { appDialogUi } from "@/components/dialog/app-dialog.i18n"
import type { VirtualScreen } from "@/lib/branch-page"
import { TgRoadLazy as TgRoad } from "./lazy.client"
import { roadUi } from "./ui.i18n"

export function roadScreen(slug: string, lang: string): VirtualScreen | null {
  if (slug !== "maps/road") return null
  const ui = roadUi(lang)
  return { title: ui.title, draw: () => <TgRoad dialogUi={appDialogUi(lang)} lang={lang} ui={ui} /> }
}
