// @local — «Домен» of this element's Telegram Mini App (core step 951-4; Roma, Telegram 623: «подключение к тому домену который уже был ранее
// добавлен в панели управления … либо смена имени … вместо идентификатора поставить человека читаемые названия»; the mocks approved in 628):
// where the site answers, a readable name instead of the id, a domain of the node's list. The state comes from the branch's door.

import { TgHead } from "../../../_components/tg-head.client"
import { TgDomainLazy as TgDomain } from "./lazy.client" // 995-2: this screen's code comes with this screen only
import { domainUi } from "./ui.i18n"

export function Widget({ lang }: { lang: string }) {
  const ui = domainUi(lang)
  return (
    <div className="flex flex-col gap-5 pb-10" data-block="tg-domain" data-app-column="">
      <TgHead line={ui.line} title={ui.title} />
      <div className="flex flex-col gap-6 px-3" data-block="tg-domain-body">
        <TgDomain lang={lang} ui={ui} />
      </div>
    </div>
  )
}
