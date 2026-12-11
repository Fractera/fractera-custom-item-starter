// @local — «Telegram-боты» of this element's Telegram Mini App (core step 951; Roma, Telegram 580: «от элемента остается единственное часть
// это Telegram которую я бы подумал вынести в отдельную группу Telegram боты и в данный момент будет один-единственный Telegram бот»). Today
// one row — the agent's own bot, asked from the core through the branch's door (an island); more bots come with the step that makes them.

import { TgAgent } from "../../../_components/tg-agent.client"
import { tgAgentUi } from "../../../_components/tg-agent.i18n"
import { TgHead } from "../../../_components/tg-head.client"
import { TgGroup, TgNote } from "@/components/tg/tg-list"
import { botsUi } from "./ui.i18n"

export function Widget({ lang }: { lang: string }) {
  const ui = botsUi(lang)
  return (
    <div className="flex flex-col gap-5 pb-10" data-block="tg-bots" data-app-column="">
      <TgHead line={ui.line} title={ui.title} />
      <div className="flex flex-col gap-6 px-3" data-block="tg-bots-body">
        <TgGroup>
          <TgAgent lang={lang} only="bot" ui={tgAgentUi(lang)} />
        </TgGroup>
        <TgNote>{ui.note}</TgNote>
      </div>
    </div>
  )
}
