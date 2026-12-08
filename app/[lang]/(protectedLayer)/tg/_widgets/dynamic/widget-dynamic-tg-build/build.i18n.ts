// Words of «Строительство» of this element's Telegram Mini App (core step 910-7; 931 — Roma, Telegram 4568, card 6aef9b65: four rows, each
// opening its own screen). `en` is the base, `ru` the translation; the dictionary is the server's — an island gets only the words it shows
// (check:lang-delivery).

/** The words the deploy row's island shows. */
export type DeployRowUi = { hint: string; onSite: string; nothing: string; waits: string }

export type BuildUi = {
  title: string
  /** `{step}` — the step the agent builds now */
  stepLine: string
  noStep: string
  quiz: string
  quizNone: string
  quizDraft: string
  /** `{p}` — percent filled, `{open}` — open questions */
  quizLine: string
  study: string
  studyNone: string
  studyEmpty: string
  /** `{n}` */
  studyCount: string
  studyTitle: string
  /** the question the bot writes under the path when there is no study yet */
  studyAsk: string
  /** `{date}`, `{verified}`, `{total}` */
  studyLine: string
  /** `{date}` */
  studyNoLedger: string
  chat: string
  chatHint: string
  github: string
  /** `{repo}` */
  githubNever: string
  githubNone: string
  deploy: string
  deployRow: DeployRowUi
}

const en: BuildUi = {
  title: "Building",
  stepLine: "Now: {step}",
  noStep: "No step yet — tell the agent in the chat what to build",
  quiz: "Quiz",
  quizNone: "not started yet",
  quizDraft: "a draft exists, the tree is not started yet",
  quizLine: "{p}% filled · open questions: {open}",
  study: "Reverse engineering",
  studyNone: "no studies yet",
  studyEmpty: "No studies yet.",
  studyCount: "studies: {n}",
  studyTitle: "Studies",
  studyAsk: "Which site, app or SDK shall I study?",
  studyLine: "{date} · {verified} of {total} checked",
  studyNoLedger: "{date} · no ledger yet",
  chat: "Go to the chat",
  chatHint: "Name a site, an app or an SDK — the agent studies it in its own study pass and keeps it here",
  github: "GitHub",
  githubNever: "{repo} · not sent yet",
  githubNone: "not connected",
  deploy: "Deploy",
  deployRow: {
    hint: "on the site, waiting, earlier versions",
    onSite: "on the site since {t}",
    nothing: "nothing waits",
    waits: "waiting: {n}",
  },
}

const ru: BuildUi = {
  title: "Строительство",
  stepLine: "Сейчас: {step}",
  noStep: "Шагов пока нет — скажите агенту в чате, что строить",
  quiz: "Квиз",
  quizNone: "ещё не начат",
  quizDraft: "черновик есть, дерево ещё не начато",
  quizLine: "готов на {p}% · открытых вопросов: {open}",
  study: "Реверс-инжиниринг",
  studyNone: "исследований пока нет",
  studyEmpty: "Исследований пока нет.",
  studyCount: "исследований: {n}",
  studyTitle: "Разборы",
  studyAsk: "Какой сайт, приложение или SDK разобрать?",
  studyLine: "{date} · проверено {verified} из {total}",
  studyNoLedger: "{date} · журнала пока нет",
  chat: "Перейти в чат",
  chatHint: "Назовите сайт, приложение или SDK — агент разберёт его в отдельном проходе и сохранит здесь",
  github: "GitHub",
  githubNever: "{repo} · ещё не отправлялся",
  githubNone: "не подключён",
  deploy: "Развёртывание",
  deployRow: {
    hint: "на сайте, ждёт выкатки, прежние версии",
    onSite: "на сайте с {t}",
    nothing: "ничего не ждёт",
    waits: "ждёт: {n}",
  },
}

const ALL: Record<string, BuildUi> = { en, ru }
export const buildUi = (lang: string): BuildUi => ALL[lang] ?? en
