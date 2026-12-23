// @local — the address of «Мои места», `tg/maps/places` (core step 996-3; it opens from «Карты»): a screen with no folder of its own
// (`childRoute({ virtual })`, lib/branch-page.tsx). `tg/place` alone draws it too: Telegram's Back from the place question's window
// (`tg/place/<ask>`) leads one step up, and there is no emptier place to come to than one's own places (lib/tg-back.mjs).

import { appDialogUi } from "@/components/dialog/app-dialog.i18n"
import type { VirtualScreen } from "@/lib/branch-page"
import { TgPlacesLazy as TgPlaces } from "./lazy.client"
import { placesUi } from "./ui.i18n"

export function placesScreen(slug: string, lang: string): VirtualScreen | null {
  if (slug !== "maps/places" && slug !== "place") return null
  const ui = placesUi(lang)
  return { title: ui.title, draw: () => <TgPlaces dialogUi={appDialogUi(lang)} lang={lang} ui={ui} /> }
}
