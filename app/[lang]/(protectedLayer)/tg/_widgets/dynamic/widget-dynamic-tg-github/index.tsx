// @local — GitHub of this element's Telegram Mini App (core step 929; Roma, Telegram 4517; the mock approved on card b9a43714: «Наконец-то
// ты сделал красиво как я ожидал. Строй именно так»): the repository, what is not sent, what is new on GitHub, «Отправить в GitHub» — the
// panel's own functions through the core (`tg/api/build`). The state comes from the door after hydration.

import { TgHead } from "../../../_components/tg-head.client"
import { TgGithubLazy as TgGithub } from "./lazy.client" // 995-2: this screen's code comes with this screen only
import { githubUi } from "./ui.i18n"

export function Widget({ lang }: { lang: string }) {
  const ui = githubUi(lang)
  return (
    <div className="flex flex-col gap-5 pb-10" data-block="tg-github" data-app-column="">
      <TgHead line={ui.line} title={ui.title} />
      <div className="flex flex-col gap-6 px-3" data-block="tg-github-body">
        <TgGithub lang={lang} ui={ui} />
      </div>
    </div>
  )
}
