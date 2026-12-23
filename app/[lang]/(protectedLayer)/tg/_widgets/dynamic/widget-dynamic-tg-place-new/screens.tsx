// @local — the addresses of «Новое место»: `tg/place/<ask id>?via=here|map|no` — the place question's window (core step 993-9), `tg/maps/places/new
// ?as=home|work` — the same way to show a place, opened from «Мои места» (996-2). Screens with no folder of their own (`childRoute({ virtual })`,
// lib/branch-page.tsx), like `choice/<id>`. The shell is drawn at once with this language's words; the islands ask the doors `tg/api/place` and
// `tg/api/places` — the person's data is never prerendered into the page.

import type { VirtualScreen } from "@/lib/branch-page"
import { placeFinderUi } from "../../../_components/tg-place-finder.i18n"
import { TgPlaceAddLazy as TgPlaceAdd, TgPlaceNewLazy as TgPlaceNew } from "./lazy.client"
import { placeNewUi } from "./ui.i18n"

/** The screen of `place/<id>` or `maps/places/new`, or null — then the address is not this widget's. */
export function placeNewScreen(slug: string, lang: string): VirtualScreen | null {
  const ui = placeNewUi(lang)
  if (slug === "maps/places/new") return { title: ui.title, draw: () => <TgPlaceAdd finderUi={placeFinderUi(lang)} lang={lang} ui={ui} /> }
  const [root, id, extra] = slug.split("/")
  if (root !== "place" || extra !== undefined || !/^[a-z0-9]{8,40}$/.test(id ?? "")) return null
  return { title: ui.title, draw: () => <TgPlaceNew finderUi={placeFinderUi(lang)} id={id} lang={lang} ui={ui} /> }
}
