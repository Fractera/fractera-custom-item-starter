// @local — «Строительство» of this element's Telegram Mini App (core step 910-7; 931 — Roma, Telegram 4568: «это четыре кнопки которые
// расположены вертикально … и каждый из них открывает свои возможности»; 4573: no chat button here; the mock approved on card 6aef9b65).
// The head says the version of the product being built (871) or the agent's current step; under it ONE card of rows, each with its
// state in one line and a chevron to its own screen: Квиз (/tg/quiz), Реверс-инжиниринг (/tg/study), Дизайн (the studio /design — core
// step 950-4, the approved mock S1), GitHub, Развёртывание. Everything else is read from this element's own folder at render (the page
// keeps 30 s); the design and deploy rows' states are islands that ask their doors after hydration.
// 951 (Roma, Telegram 597: «проваливаемся в экран … первая карточка с одним действием открыть сайт», then what building holds): this is
// the screen of «Ваш сайт • Приложение» — «Открыть сайт», then «Строительство»
// with «Настройки сайта» under «Дизайн» (CONFIG left «Элемент», which is gone). The address stays `tg/build`.

import { TgHead } from "../../../_components/tg-head.client"
import { TgGroup, TgRow } from "@/components/tg/tg-list"
import { elementFacts } from "../../../_libs/element-facts"
import { quizGrowth, quizStats, readQuiz } from "../../../_libs/quiz"
import { fill } from "../../../_libs/words"
import { buildUi } from "./build.i18n"
import { DeployRow } from "./deploy-row.client"
import { DesignRow } from "./design-row.client"
import { DomainRow } from "./domain-row.client"
import { readRepo } from "./repo"
import { readStudies } from "./studies"
import { quizUi } from "./ui.i18n"

export function Widget({ lang }: { lang: string }) {
  const ui = buildUi(lang)
  const q = quizUi(lang)
  const quiz = readQuiz()
  const studies = readStudies()
  const repo = readRepo()
  const { step } = elementFacts()
  // 910-7 (Roma, Telegram 3771): once the quiz is cut into versions (871), the head says the version being built.
  const growth = quiz ? quizGrowth(quiz) : null
  const now = growth?.planned ? growth.now : null
  const line = now ? [fill(q.now[now.state], { n: now.n }), now.name].filter(Boolean).join(" · ") : step ? fill(ui.stepLine, { step }) : ui.noStep
  const stats = quiz ? quizStats(quiz) : null
  const quizHint = !stats ? ui.quizNone : stats.questions ? fill(ui.quizLine, { p: stats.percent, open: stats.open }) : ui.quizDraft
  // the repository is the line, the day of the last push the value on the right (390 px: «example/name · отправлено …» was cut)
  const repoHint = repo ? (repo.pushedAt ? repo.repo : fill(ui.githubNever, { repo: repo.repo })) : ui.githubNone
  const pushed = repo?.pushedAt ? new Date(`${repo.pushedAt}T12:00:00Z`).toLocaleDateString(lang, { day: "numeric", month: "short", timeZone: "UTC" }) : null
  return (
    <div className="flex flex-col gap-5 pb-10" data-block="tg-build" data-app-column="">
      <TgHead line={line} title={ui.site} />
      <div className="flex flex-col gap-6 px-3" data-block="tg-build-body">
        <TgGroup>
          <TgRow external hint={ui.openSiteHint} href={`/${lang}`} icon="globe" title={ui.openSite} />
        </TgGroup>
        <TgGroup title={ui.building}>
          <TgRow hint={quizHint} href={`/${lang}/tg/quiz`} icon="list-tree" title={ui.quiz} tone="purple" />
          <TgRow divided hint={studies.length ? fill(ui.studyCount, { n: studies.length }) : ui.studyNone} href={`/${lang}/tg/study`} icon="scan-search" title={ui.study} tone="orange" />
          <DesignRow href={`/${lang}/design`} lang={lang} title={ui.design} ui={ui.designRow} />
          <TgRow divided hint={ui.siteSettingsHint} href={`/${lang}/admin/site-settings`} icon="sliders-horizontal" title={ui.siteSettings} />
          <DomainRow hint={ui.domainHint} href={`/${lang}/tg/domain`} lang={lang} title={ui.domain} />
          <TgRow aside={pushed} divided hint={repoHint} href={`/${lang}/tg/github`} icon="github" title={ui.github} tone="gray" />
          <DeployRow href={`/${lang}/tg/deploy`} lang={lang} title={ui.deploy} ui={ui.deployRow} />
        </TgGroup>
      </div>
    </div>
  )
}
