// @local — the two screens of «Строительство» that were its tabs (core step 931; Roma, Telegram 4568: «каждый из них открывает свои
// возможности», card 6aef9b65): /tg/quiz — the product quiz (852-7) with «Перейти в чат» carrying its first open question; /tg/study — the
// studies of `study/` with «Перейти в чат» asking which product to study. Drawn at addresses without a folder (`quizScreen`).

import { TgHead } from "../../../_components/tg-head.client"
import { TgGroup, TgNote, TgRows } from "@/components/tg/tg-list"
import { TgToChat } from "../../../_components/tg-to-chat.client"
import { openNodes, readQuiz } from "../../../_libs/quiz"
import { fill } from "../../../_libs/words"
import { buildUi } from "./build.i18n"
import { QuizTab } from "./quiz-tab"
import { readStudies } from "./studies"
import { quizUi } from "./ui.i18n"

export function QuizScreen({ lang }: { lang: string }) {
  const b = buildUi(lang)
  const ui = quizUi(lang)
  const quiz = readQuiz()
  const open = quiz ? openNodes(quiz) : []
  const href = `/${lang}/tg/quiz`
  return (
    <div className="flex flex-col gap-5 pb-10" data-block="tg-quiz-screen" data-app-column="">
      <TgHead line={b.title} title={ui.title} />
      <div className="flex flex-col gap-6 px-3" data-block="tg-quiz-screen-body">
        <TgToChat hint={ui.toChatHint} label={ui.toChat} lang={lang} section={{ path: [b.title, ui.title], href, ask: open[0]?.q ?? null }} />
        <QuizTab href={href} lang={lang} open={open} quiz={quiz} ui={ui} />
      </div>
    </div>
  )
}

export function StudyScreen({ lang }: { lang: string }) {
  const ui = buildUi(lang)
  const studies = readStudies()
  const href = `/${lang}/tg/study`
  return (
    <div className="flex flex-col gap-5 pb-10" data-block="tg-study" data-app-column="">
      <TgHead line={ui.title} title={ui.study} wrap />
      <div className="flex flex-col gap-6 px-3" data-block="tg-study-body">
        <TgToChat hint={ui.chatHint} label={ui.chat} lang={lang} section={{ path: [ui.title, ui.study], href, ask: studies.length ? null : ui.studyAsk }} />
        {studies.length ? (
          <TgGroup aside={String(studies.length)} title={ui.studyTitle}>
            <TgRows
              rows={studies.map((s) => {
                // the day of the study and how far REA's ledger is checked — the agent's own notes stay the agent's
                const date = s.date ? new Date(`${s.date}T12:00:00Z`).toLocaleDateString(lang, { day: "numeric", month: "short", timeZone: "UTC" }) : ""
                return {
                  icon: "folder-search",
                  tone: "indigo" as const,
                  title: s.site,
                  hint: s.total ? fill(ui.studyLine, { date, verified: s.verified, total: s.total }) : fill(ui.studyNoLedger, { date }),
                }
              })}
            />
          </TgGroup>
        ) : <TgNote>{ui.studyEmpty}</TgNote>}
      </div>
    </div>
  )
}
