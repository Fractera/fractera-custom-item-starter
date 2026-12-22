// @local — «Развёртывание» of this element's Telegram Mini App (core step 929; Roma, Telegram 4517; the mock approved on card b9a43714):
// what is on the site, what waits, «Выкатить на сайт», and going back to an earlier version — the panel's own deploy and rollback through
// the core (`tg/api/build`). The state comes from the door after hydration.

import { TgHead } from "../../../_components/tg-head.client"
import { TgDeployLazy as TgDeploy } from "./lazy.client" // 995-2: this screen's code comes with this screen only
import { deployUi } from "./ui.i18n"

export function Widget({ lang }: { lang: string }) {
  const ui = deployUi(lang)
  return (
    <div className="flex flex-col gap-5 pb-10" data-block="tg-deploy" data-app-column="">
      <TgHead line={ui.line} title={ui.title} />
      <div className="flex flex-col gap-6 px-3" data-block="tg-deploy-body">
        <TgDeploy lang={lang} ui={ui} />
      </div>
    </div>
  )
}
