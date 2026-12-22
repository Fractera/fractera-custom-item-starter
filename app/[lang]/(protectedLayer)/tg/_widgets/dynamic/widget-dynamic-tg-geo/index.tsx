// @local — «Geo» of this element's Telegram Mini App (node step 918; Roma, Telegram 4103: «раздел как Cron … провалимся внутрь … малый
// средний большой и огромный радиус»; the mock approved in 4113 «Я полностью поддерживаю»): the reminders by place around the person — three
// numbers, the four circles, «Ты здесь» and the reminders inside the chosen circle, the nearest first; a row opens its matter. No «Добавить»:
// the agent sets a reminder from the chat (`npm run projects -- near`). The list comes from the place door after hydration.

import { TgHead } from "../../../_components/tg-head.client"
import { TgGeoLazy as TgGeo } from "./lazy.client" // 995-2: this screen's code comes with this screen only
import { geoUi } from "./ui.i18n"

export function Widget({ lang }: { lang: string }) {
  const ui = geoUi(lang)
  return (
    <div className="flex flex-col gap-5 pb-10" data-block="tg-geo" data-app-column="">
      <TgHead line={ui.line} title={ui.title} />
      <div className="flex flex-col gap-4 px-3" data-block="tg-geo-body">
        <TgGeo lang={lang} ui={ui} />
      </div>
    </div>
  )
}
