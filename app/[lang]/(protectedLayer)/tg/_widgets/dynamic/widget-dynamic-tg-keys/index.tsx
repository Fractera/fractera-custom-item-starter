// @local — «Ключи» of this element's Telegram Mini App (core step 927; Roma, Telegram 4483: «…в елемента такого нет и ввод ключа только
// через сайт. Нужно сделать»): the third-party keys this element declares in its `.env.example` (`# kind: foreign`), each set or not, and
// «Ввести» into the core's secure form — the key never passes this element's code or the chat. The list comes from the keys door.

import { TgHead } from "../../../_components/tg-head.client"
import { TgKeysLazy as TgKeys } from "./lazy.client" // 995-2: this screen's code comes with this screen only
import { keysUi } from "./ui.i18n"

export function Widget({ lang }: { lang: string }) {
  const ui = keysUi(lang)
  return (
    <div className="flex flex-col gap-5 pb-10" data-block="tg-keys" data-app-column="">
      <TgHead line={ui.line} title={ui.title} />
      <div className="flex flex-col gap-4 px-3" data-block="tg-keys-body">
        <TgKeys lang={lang} ui={ui} />
      </div>
    </div>
  )
}
