// @local — the home screen of this element's Telegram Mini App (node step 821; the owner's mock v2 A, «идеально» 438; 840-4 — its top is the
// Pult's top, Telegram 971): «Как начать» until «Прочитано», the agent's card, «Топливо подписки» and «Ждёт вас» (an island asking the core
// through the branch's door), and the four sections on coloured tiles with what each holds now (today's calendar lives in Cron's line).

import { elementName } from "../../../_libs/element-name"
import { TgHomeAgent, TgNatives } from "../../../_components/tg-home-agent.client"
import { TgStopGate } from "../../../_components/tg-claude-stop.client"
import { tgClaudeStopUi } from "../../../_components/tg-claude-stop.i18n"
import { tgAgentUi } from "../../../_components/tg-agent.i18n"
import { tgWaitUi } from "../../../_components/tg-wait.i18n"
import { appDialogUi } from "@/components/dialog/app-dialog.i18n"
import { TgHead } from "../../../_components/tg-head.client"
import { TgIntro } from "../../../_components/tg-intro.client"
import { TgSearch } from "../../../_components/tg-search.client"
import { tgIntroUi } from "../../../_components/tg-intro.i18n"
import { TgGeoHint } from "../../../_components/tg-geo-hint.client"
import { TgGroup, TgIcon, TgRow } from "../../../_components/tg-list"
import { TgRowView } from "../../../_components/tg-row"
import { calendarFacts, elementFacts, settingsFilled } from "../../../_libs/element-facts"
import { projectsSummary } from "../../../_libs/projects"
import { fill, plural } from "../../../_libs/words"
import { homeUi } from "./ui.i18n"

export function Widget({ lang }: { lang: string }) {
  const ui = homeUi(lang)
  const base = `/${lang}/tg`
  const cal = calendarFacts()
  const on = cal.entries.filter((e) => e.on)
  const p = projectsSummary(lang)
  const facts = elementFacts()
  return (
    <div className="flex flex-col gap-5 pb-10" data-block="tg-home" data-app-column="">
      <TgHead line={ui.line} refresh={ui.refresh} title={elementName(lang)} />
      <div className="flex flex-col gap-6 px-3" data-block="tg-home-body">
        {/* 944-4 (core step 944, Roma 204): while the agent's Claude account stands, the home is ONE screen — why, when, one way out */}
        <TgStopGate lang={lang} ui={tgClaudeStopUi(lang)}>
        <TgSearch lang={lang} ui={ui.search} />
        <TgHomeAgent dialogUi={appDialogUi(lang)} lang={lang} ui={tgAgentUi(lang)} waitUi={tgWaitUi(lang)} />
        <TgIntro ui={tgIntroUi(lang)} />
        <TgGroup title={ui.sections}>
          <TgRow href={`${base}/projects`} hint={fill(ui.projectsHint, { directions: plural(ui.directions, p.groups, lang), n: p.started })} icon="layout-grid" title={ui.projects} />
          <TgRow divided hint={[plural(ui.cronTasks, on.length, lang), cal.next ? fill(ui.cronNext, { time: cal.next.time }) : null].filter(Boolean).join(" · ")} href={`${base}/cron`} icon="calendar-days" title={ui.cron} />
          {/* 918 (the mock approved in 4113): «Geo» — how many reminders by place wait and the nearest, asked by an island */}
          <TgRowView divided href={`${base}/geo`} media={<TgIcon name="map-pin" />} title={ui.geo} tone="pink"><TgGeoHint lang={lang} ui={ui.geoHint} /></TgRowView>
          <TgRow divided hint={ui.elementHint} href={`${base}/element`} icon="boxes" title={ui.element} />
          <TgRow divided hint={fill(ui.settingsHint, { n: settingsFilled(facts) })} href={`${base}/settings`} icon="settings" title={ui.settings} />
        </TgGroup>
        <TgNatives lang={lang} ui={tgAgentUi(lang)} />
        </TgStopGate>
      </div>
    </div>
  )
}
