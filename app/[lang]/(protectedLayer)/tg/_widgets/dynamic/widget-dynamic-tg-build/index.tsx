// @local — «Строительство» of this element's Telegram Mini App (core step 910-7; Roma, Telegram 3488: «На вкладке строительства показал
// бы кнопку перейти в чат которая перенесёт соответствующую метку, а также две вкладки: Quiz и реверс-инжиниринг. Там же … кнопкой
// GitHub»; his «это то что я ожидаю» on card 5ca52c05). The focal point is the chat about building; the head says the version of the product
// being built (871) or the agent's current step; the tabs are the product quiz and the studies of `study/`; the repository and the deploy close the screen. Everything is read
// from this element's own folder and data at render (the page keeps 30 s); the tabs and the GitHub row are the islands.

import { TgHead } from "../../../_components/tg-head.client"
import { TgGroup, TgNote, TgRow, TgRows } from "../../../_components/tg-list"
import { elementFacts } from "../../../_libs/element-facts"
import { openNodes, quizGrowth, readQuiz } from "../../../_libs/quiz"
import { fill } from "../../../_libs/words"
import { buildUi } from "./build.i18n"
import { QuizTab } from "./quiz-tab"
import { readRepo } from "./repo"
import { readStudies } from "./studies"
import { BuildTabs } from "./tabs.client"
import { quizUi } from "./ui.i18n"

export function Widget({ lang }: { lang: string }) {
  const ui = buildUi(lang)
  const q = quizUi(lang)
  const href = `/${lang}/tg/build`
  const quiz = readQuiz()
  const open = quiz ? openNodes(quiz) : []
  const studies = readStudies()
  const repo = readRepo()
  const { step } = elementFacts()
  // 910-7 (Roma, Telegram 3771: «теперь он ещё показывает какой версии мы разрабатываем»): once the quiz is cut into versions (871), the
  // head says the version being built — the person thinks in versions of the product; the agent's step stays the line before that.
  const growth = quiz ? quizGrowth(quiz) : null
  const now = growth?.planned ? growth.now : null
  const line = now ? [fill(q.now[now.state], { n: now.n }), now.name].filter(Boolean).join(" · ") : step ? fill(ui.stepLine, { step }) : ui.noStep
  // the repository is the line, the day of the last push the value on the right (390 px: «example/name · отправлено …» was cut)
  const repoHint = repo ? (repo.pushedAt ? repo.repo : fill(ui.githubNever, { repo: repo.repo })) : ui.githubNone
  const pushed = repo?.pushedAt ? new Date(`${repo.pushedAt}T12:00:00Z`).toLocaleDateString(lang, { day: "numeric", month: "short" }) : null
  return (
    <div className="flex flex-col gap-5 pb-10" data-block="tg-build" data-app-column="">
      <TgHead line={line} title={ui.title} />
      <div className="flex flex-col gap-6 px-3" data-block="tg-build-body">
        <BuildTabs
          chat={{
            quiz: { path: [ui.title, ui.tabs.quiz], href, ask: open[0]?.q ?? null },
            // the context door takes an address without a hash (tg/api/context, HREF): the path names the tab
            study: { path: [ui.title, ui.tabs.study], href, ask: studies.length ? null : ui.studyAsk },
          }}
          lang={lang}
          quiz={<QuizTab href={href} lang={lang} open={open} quiz={quiz} ui={q} />}
          study={studies.length ? (
            <TgGroup aside={String(studies.length)} title={ui.studyTitle}>
              <TgRows
                rows={studies.map((s) => {
                  // the day of the study and how far REA's ledger is checked — the agent's own notes stay the agent's
                  const date = s.date ? new Date(`${s.date}T12:00:00Z`).toLocaleDateString(lang, { day: "numeric", month: "short" }) : ""
                  return {
                    icon: "folder-search",
                    tone: "indigo" as const,
                    title: s.site,
                    hint: s.total ? fill(ui.studyLine, { date, verified: s.verified, total: s.total }) : fill(ui.studyNoLedger, { date }),
                  }
                })}
              />
            </TgGroup>
          ) : <TgNote>{ui.studyNone}</TgNote>}
          ui={ui.tabs}
        />
        <TgGroup title={ui.repoTitle}>
          {/* 929 (Roma 4517: «есть вкладка GitHub есть вкладка развёртывания они не работают»): both open their own screens */}
          <TgRow aside={pushed} hint={repoHint} href={`/${lang}/tg/github`} icon="github" title={ui.github} tone="gray" />
          <TgRow divided hint={ui.deployHint} href={`/${lang}/tg/deploy`} icon="rocket" title={ui.deploy} />
        </TgGroup>
      </div>
    </div>
  )
}
