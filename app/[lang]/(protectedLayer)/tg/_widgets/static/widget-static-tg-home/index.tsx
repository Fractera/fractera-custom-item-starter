// @local — the home screen of this element's Telegram Mini App (node step 821; the owner's mock v2 A, «идеально» 438; 840-4 — its top is the
// Pult's top, Telegram 971): «Как начать» until «Прочитано», the agent's card, «Топливо подписки» and «Ждёт вас» (an island asking the core
// through the branch's door), and the four sections on coloured tiles with what each holds now (today's calendar lives in Cron's line).
// 951 (Roma, Telegram 580–608, the mocks approved in 608): the home is the drawer 1:1 — «Ваш сайт • Приложение» (one row → the site's
// screen of two cards), «Проекты», Cron, Geo, «Telegram-боты», «Пользователи», «Настройки»; a kind of apps stands here only once it has
// an app (`lib/tg-apps.mjs`), until then in «Настройки». «Элемент» and the node's native elements are gone from an element's remote.
// 987-0 (Roma, Telegram 2508, 2527, 2580; the mock approved 2538): «Сегодня» opens the home — «План», «Дела», «Карта дня» — right above
// today's notices; the same three items stand in the drawer, first after «Главная». 1006-3: another day by the calendar beside it.
// 1012-2 (the screens 25–27 agreed in Telegram 4571–4577): the browser's plate between «Сегодня» and the agent, only when it needs the person.
// 1015 (Roma, 2026-12-26, Telegram 4853, 4857, 4860): under it, apart, the plate of the mail while it is not connected; then «Ждёт вас» — the node's cards, the matters' questions, the letters — and «Уведомления», above the agent.
// 1036-4 (Roma, 2026-12-29, Telegram 5894, 5896; the screens 1–4 agreed in 5939): above «Сегодня» — the clock, until the person says whose hour it is: which day is today depends on it.

import { elementName } from "../../../_libs/element-name"
import { PersonClock } from "@/_tools/tool-person-clock/client/person-clock.client"
import { tgClockUi } from "../../../_components/tg-clock.i18n"
import { TgHomeAgent } from "../../../_components/tg-home-agent.client"
import { TgAgent } from "../../../_components/tg-agent.client"
import { earlyStart } from "@/lib/early-door.mjs"
import { APP_KINDS, appsOf, elementApps, placeOf } from "@/lib/tg-apps.mjs"
import { TgStopGate } from "../../../_components/tg-claude-stop.client"
import { tgClaudeStopUi } from "../../../_components/tg-claude-stop.i18n"
import { tgAgentUi } from "../../../_components/tg-agent.i18n"
import { tgWaitUi } from "../../../_components/tg-wait.i18n"
import { appDialogUi } from "@/components/dialog/app-dialog.i18n"
import { TgHead } from "../../../_components/tg-head.client"
import { TgIntro } from "../../../_components/tg-intro.client"
import { TgSearch } from "../../../_components/tg-search.client"
import { tgDayUi } from "../../../_components/tg-day.i18n"
import { tgIntroUi } from "../../../_components/tg-intro.i18n"
import { TgGeoHint } from "../../../_components/tg-geo-hint.client"
import { TgGroup, TgIcon, TgRow } from "@/components/tg/tg-list"
import { TgRowView } from "@/components/tg/tg-row"
import { calendarFacts, elementFacts, settingsFilled } from "../../../_libs/element-facts"
import { projectsSummary } from "../../../_libs/projects"
import { fill, plural } from "../../../_libs/words"
import { homeUi } from "./ui.i18n"
import { TgToday } from "./today.client"
import { BrowserPlate } from "./browser-plate.client"
import { MailPlateView } from "./mail-plate.client"

/** 951: the tile of a kind of apps — the same on home, in the drawer and in «Настройки». */
const KIND_ICON: Record<string, string> = { telegram: "send", android: "smartphone", ios: "apple" }

export function Widget({ lang }: { lang: string }) {
  const ui = homeUi(lang)
  const base = `/${lang}/tg`
  const cal = calendarFacts()
  const on = cal.entries.filter((e) => e.on)
  const p = projectsSummary(lang)
  const facts = elementFacts()
  const apps = elementApps()
  return (
    <div className="flex flex-col gap-5 pb-10" data-block="tg-home" data-app-column="">
      {/* 1013-2: the home's two questions leave with its first frame, not after its scripts */}
      <script dangerouslySetInnerHTML={{ __html: earlyStart([{ url: `${base}/api/agent` }, { url: `${base}/api/day`, day: true }, { url: `/${lang}/browser/api/browser` }, { url: `${base}/api/waits` }, { url: `/${lang}/mail/api/mail` }, { url: `${base}/api/clock` }]) }} />
      <TgHead line={ui.line} refresh={ui.refresh} title={elementName(lang)} />
      <div className="flex flex-col gap-6 px-3" data-block="tg-home-body">
        {/* 944-4 (core step 944, Roma 204): while the agent's Claude account stands, the home is ONE screen — why, when, one way out */}
        <TgStopGate lang={lang} ui={tgClaudeStopUi(lang)}>
        <TgSearch lang={lang} ui={ui.search} />
        <PersonClock door={`${base}/api/clock`} lang={lang} settings={`${base}/settings`} ui={tgClockUi(lang)} />
        <TgToday
          base={base}
          lang={lang}
          tiles={[
            { slug: "plan", media: <TgIcon className="size-6" name="calendar-clock" />, tone: "indigo", title: ui.plan, hint: ui.planHint },
            { slug: "deeds", media: <TgIcon className="size-6" name="list-checks" />, tone: "orange", title: ui.deeds, hint: ui.deedsHint },
            { slug: "geochron", media: <TgIcon className="size-6" name="map" />, tone: "teal", title: ui.dayMap, hint: ui.dayMapHint },
          ]}
          title={ui.today}
          words={tgDayUi(lang)}
        />
        <BrowserPlate lang={lang} ui={ui.browser} />
        <MailPlateView lang={lang} ui={ui.mail} />
        <TgHomeAgent dialogUi={appDialogUi(lang)} lang={lang} ui={tgAgentUi(lang)} waitUi={tgWaitUi(lang)} />
        <TgIntro ui={tgIntroUi(lang)} />
        <TgGroup>
          <TgRow hint={ui.siteHint} href={`${base}/build`} icon="app-window" title={ui.site} />
          {APP_KINDS.filter((k) => placeOf(k, apps) === "home").map((k) => (
            <TgRow divided hint={plural(ui.kindHint, appsOf(k, apps).length, lang)} href={`${base}/apps-${k}`} icon={KIND_ICON[k]} key={k} title={ui.kinds[k]} />
          ))}
        </TgGroup>
        <TgGroup>
          <TgRow href={`${base}/projects`} hint={fill(ui.projectsHint, { directions: plural(ui.directions, p.groups, lang), n: p.started })} icon="layout-grid" title={ui.projects} />
          <TgRow divided hint={[plural(ui.cronTasks, on.length, lang), cal.next ? fill(ui.cronNext, { time: cal.next.time }) : null].filter(Boolean).join(" · ")} href={`${base}/cron`} icon="calendar-days" title={ui.cron} />
          {/* 918 (the mock approved in 4113): «Geo» — how many reminders by place wait and the nearest, asked by an island */}
          <TgRowView divided href={`${base}/geo`} media={<TgIcon name="map-pin" />} title={ui.geo} tone="pink"><TgGeoHint lang={lang} ui={ui.geoHint} /></TgRowView>
        </TgGroup>
        <TgGroup title={ui.bots}>
          <TgAgent lang={lang} only="bot" ui={tgAgentUi(lang)} />
        </TgGroup>
        <TgGroup>
          <TgRow hint={ui.usersHint} href={`/${lang}/admin/users`} icon="users" title={ui.users} />
          <TgRow divided hint={fill(ui.settingsHint, { n: settingsFilled(facts) })} href={`${base}/settings`} icon="settings" title={ui.settings} />
        </TgGroup>
        </TgStopGate>
      </div>
    </div>
  )
}
