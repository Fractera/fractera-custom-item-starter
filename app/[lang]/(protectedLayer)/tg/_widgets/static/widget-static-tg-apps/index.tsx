// @local — a kind of the element's apps in its Telegram Mini App: Telegram, Android or iOS (core step 951; Roma, Telegram 589: «их будет
// много … пользователь выбирает одно из телеграмм приложений проваливается в него и внутри видит … перейти в Telegram приложений или
// строительство»; 591: «включая кнопку добавить … стандартные интерфейс с текстом скоро»). The list of this kind's apps (none can be made
// yet), then «Добавить» → the window «Скоро» with that kind's words. Opened from «Настройки» while the kind has no app, from home after.

import { TgHead } from "../../../_components/tg-head.client"
import { TgSoon, TgSoonAdd } from "../../../_components/tg-soon.client"
import { tgSoonUi } from "../../../_components/tg-soon.i18n"
import { appDialogUi } from "@/components/dialog/app-dialog.i18n"
import { TgGroup, TgRow } from "@/components/tg/tg-list"
import { appsOf, elementApps } from "@/lib/tg-apps.mjs"
import { appsUi } from "./ui.i18n"

export function Widget({ lang, kind }: { lang: string; kind: "telegram" | "android" | "ios" }) {
  const ui = appsUi(lang)
  const apps = appsOf(kind, elementApps()) as { id: string; title: string }[]
  return (
    <div className="flex flex-col gap-5 pb-10" data-block="tg-apps" data-app-column="">
      <TgHead line={ui.lines[kind]} title={ui.titles[kind]} />
      <div className="flex flex-col gap-6 px-3" data-block="tg-apps-body">
        <TgGroup>
          {apps.map((a, i) => <TgRow divided={i > 0} href={`/${lang}/tg/apps-${kind}/${a.id}`} icon="app-window" key={a.id} title={a.title} />)}
          {apps.length ? null : <TgRow hint={ui.none} title={ui.empty} />}
          <TgSoonAdd divided id={kind} label={ui.add} />
        </TgGroup>
      </div>
      <TgSoon dialogUi={appDialogUi(lang)} ui={tgSoonUi(lang)} />
    </div>
  )
}
