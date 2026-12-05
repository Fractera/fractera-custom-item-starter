// Words of «Строительство» of this element's Telegram Mini App (core step 910-7; Roma, Telegram 3488, card 5ca52c05). `en` is the base,
// `ru` the translation; the dictionary is the server's — the tabs island gets only the words it shows (check:lang-delivery).

export type BuildTabsUi = { list: string; quiz: string; study: string; chat: string; chatHint: string }

export type BuildUi = {
  title: string
  /** `{step}` — the step the agent builds now */
  stepLine: string
  noStep: string
  tabs: BuildTabsUi
  studyTitle: string
  studyNone: string
  /** the question the bot writes under the path when there is no study yet */
  studyAsk: string
  /** `{date}`, `{verified}`, `{total}` */
  studyLine: string
  /** `{date}` */
  studyNoLedger: string
  repoTitle: string
  github: string
  /** `{repo}` */
  githubNever: string
  githubNone: string
  deploy: string
  deployHint: string
  soon: string
}

const en: BuildUi = {
  title: "Building",
  stepLine: "Now: {step}",
  noStep: "No step yet — tell the agent in the chat what to build",
  tabs: {
    list: "Building",
    quiz: "Quiz",
    study: "Reverse engineering",
    chat: "Go to the chat",
    chatHint: "The agent gets this tab's tag and goes on from it",
  },
  studyTitle: "Studies",
  studyNone: "No study yet. Press «Go to the chat» and name a site, an app or an SDK — the agent studies it in its own study pass and keeps it here.",
  studyAsk: "Which site, app or SDK shall I study?",
  studyLine: "{date} · {verified} of {total} checked",
  studyNoLedger: "{date} · no ledger yet",
  repoTitle: "Repository",
  github: "GitHub",
  githubNever: "{repo} · not sent yet",
  githubNone: "Not connected — say «connect GitHub» in the chat",
  deploy: "Preview and deploy",
  deployHint: "accept or roll back",
  soon: "soon",
}

const ru: BuildUi = {
  title: "Строительство",
  stepLine: "Сейчас: {step}",
  noStep: "Шагов пока нет — скажите агенту в чате, что строить",
  tabs: {
    list: "Строительство",
    quiz: "Квиз",
    study: "Реверс-инжиниринг",
    chat: "Перейти в чат",
    chatHint: "Агент получит метку этой вкладки и продолжит с неё",
  },
  studyTitle: "Разборы",
  studyNone: "Разборов пока нет. Нажмите «Перейти в чат» и назовите сайт, приложение или SDK — агент разберёт его в отдельном проходе и сохранит здесь.",
  studyAsk: "Какой сайт, приложение или SDK разобрать?",
  studyLine: "{date} · проверено {verified} из {total}",
  studyNoLedger: "{date} · журнала пока нет",
  repoTitle: "Репозиторий",
  github: "GitHub",
  githubNever: "{repo} · ещё не отправлялся",
  githubNone: "Не подключён — скажите в чате «подключи GitHub»",
  deploy: "Предпросмотр и развёртывание",
  deployHint: "принять или откатить",
  soon: "скоро",
}

const ALL: Record<string, BuildUi> = { en, ru }
export const buildUi = (lang: string): BuildUi => ALL[lang] ?? en
