// @local — the screen «Карта дня» of this element's Mini App (core step 987-0; Roma, Telegram 2580: «пусть кнопки будут созданы … на них
// будет сейчас только стрелочку назад и надпись скоро появится»): the way back to the home's «Сегодня» and «Скоро появится», until step 1006-6
// builds it on Geochron's roads. Its two neighbours, «План» and «Дела», live in `widget-dynamic-tg-day`.

import { TgHead } from "../../../_components/tg-head.client"
import { EmptyState } from "@/components/ui/empty-state"
import { todayUi } from "./ui.i18n"

export function Widget({ lang }: { lang: string }) {
  const ui = todayUi(lang)
  return (
    <div className="flex flex-col gap-5 pb-10" data-block="tg-today-screen" data-app-column="">
      <TgHead back={{ href: `/${lang}/tg`, label: ui.back }} title={ui.title} />
      <div className="px-3" data-block="tg-today-screen-body">
        <EmptyState data-block="a3cvx" title={ui.soon} />
      </div>
    </div>
  )
}
