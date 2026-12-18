// @local — the screens «План», «Дела» and «Геохрон» of this element's Mini App (core step 987-0; Roma, Telegram 2580: «пусть кнопки будут
// созданы можешь для них вызывать экраны но на них будет сейчас только стрелочку назад и надпись скоро появится»): the way back to the
// home's «Сегодня» and «Скоро появится», until each is built — «План» and «Дела» by step 987, «Геохрон» once the native element lives here.

import { TgHead } from "../../../_components/tg-head.client"
import { EmptyState } from "@/components/ui/empty-state"
import { todayUi } from "./ui.i18n"

export function Widget({ lang, which }: { lang: string; which: "plan" | "deeds" | "geochron" }) {
  const ui = todayUi(lang)
  return (
    <div className="flex flex-col gap-5 pb-10" data-block="tg-today-screen" data-app-column="">
      <TgHead back={{ href: `/${lang}/tg`, label: ui.back }} title={ui.titles[which]} />
      <div className="px-3" data-block="tg-today-screen-body">
        <EmptyState data-block="a3cvx" title={ui.soon} />
      </div>
    </div>
  )
}
