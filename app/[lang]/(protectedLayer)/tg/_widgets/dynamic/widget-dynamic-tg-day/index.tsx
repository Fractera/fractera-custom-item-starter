// @local — «План», «Дела» and «Карта дня» of this element's Mini App (core steps 987-0, 1006-4, 1006-6; Roma, Telegram 2508–2548, 3955): the server's half — the words;
// the day itself is the island's.
import { mailRowUi } from "../../../_components/tg-mail-row.i18n"
import { placeFinderUi } from "../../../_components/tg-place-finder.i18n"
import { tgDayUi } from "../../../_components/tg-day.i18n"
import { TgDayScreenLazy } from "./lazy.client"
import { planUi } from "./plan.i18n"
import type { TalkWords } from "./plan-talk.client"
import { dayUi } from "./ui.i18n"

export function Widget({ lang, which, talk }: { lang: string; which: "plan" | "deeds" | "map"; talk: TalkWords }) {
  return <TgDayScreenLazy finder={placeFinderUi(lang)} lang={lang} mail={mailRowUi(lang)} plan={planUi(lang)} talk={talk} ui={dayUi(lang)} which={which} words={tgDayUi(lang)} />
}
