// @local — «Карты» of this element's Telegram Mini App (core step 996, the cabin's part 1; Roma, 2026-12-22, Telegram 3675: «все настройки
// должны приходить через личный штаб»; 3703: «пользователю нужно сказать чтобы он выбирал минимально достаточный размер карт»; the stills
// 3707–3712 agreed in 3722). The street maps live in the node's engine (Geochron); this screen chooses, loads and deletes them. Its door —
// `tg/api/maps`; its words — ui.i18n.ts.

import { appDialogUi } from "@/components/dialog/app-dialog.i18n"
import { TgMapsLazy as TgMaps } from "./lazy.client" // 995-2: this screen's code comes with this screen only
import { mapsUi } from "./ui.i18n"

export function Widget({ lang }: { lang: string }) {
  return <TgMaps dialogUi={appDialogUi(lang)} lang={lang} ui={mapsUi(lang)} />
}
