// @local — «Почта» of this element's Telegram Mini App (core step 1011-7; Roma, 2026-12-24, Telegram 4167, 4337: in a custom element only the choice of the box): the mailbox letters go from and answers come
// to. The box itself lives in the node's mail element, its password — in the core's secure form.

import { TgHead } from "../../../_components/tg-head.client"
import { TgMailLazy as TgMail } from "./lazy.client"
import { mailUi } from "./ui.i18n"

export function Widget({ lang }: { lang: string }) {
  const ui = mailUi(lang)
  return (
    <div className="flex flex-col gap-5 pb-10" data-app-column="" data-block="tg-mail">
      <TgHead line={ui.line} title={ui.title} />
      <div className="flex flex-col gap-5 px-3" data-block="tg-mail-body">
        <TgMail lang={lang} ui={ui} />
      </div>
    </div>
  )
}
