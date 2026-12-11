// Words of «Строительство» of this element's Telegram Mini App (core step 910-7; 931 — Roma, Telegram 4568, card 6aef9b65: four rows, each
// opening its own screen; 950-4 — «Дизайн», the third row, opens the design studio). `en` is the base, `ru` the translation; the
// dictionary is the server's — an island gets only the words it shows (check:lang-delivery).

/** The words the deploy row's island shows. */
export type DeployRowUi = { hint: string; onSite: string; nothing: string; waits: string }

/** The words the design row's island shows (950-4): `{n}` — skills in the open set, `{r}` — prototypes ready, `{name}` — the approved skill. */
export type DesignRowUi = { hint: string; none: string; chosen: string; ready: string; approved: string }

export type BuildUi = {
  title: string
  /** 951: the site's screen — «Открыть сайт», then the group «Строительство» with «Настройки сайта» (CONFIG, moved from «Элемент») */
  site: string; siteLine: string; openSite: string; openSiteHint: string; building: string; siteSettings: string; siteSettingsHint: string
  /** 951-4: «Домен» — the address, a readable name, an own domain */
  domain: string; domainHint: string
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
  design: string
  designRow: DesignRowUi
}

const en: BuildUi = {
  title: "Building",
  site: "Your site", siteLine: "The site and its building", openSite: "Open the site", openSiteHint: "the element's public pages", building: "Building",
  siteSettings: "Site settings", siteSettingsHint: "name, menu, languages, sign-in", domain: "Domain", domainHint: "address and a readable name",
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
  design: "Design",
  designRow: {
    hint: "skills, brief, prototypes",
    none: "no skills chosen to compare",
    chosen: "{n} of 5 chosen",
    ready: "{n} of 5 chosen · {r} ready",
    approved: "approved: {name}",
  },
}

const ru: BuildUi = {
  title: "Строительство",
  site: "Ваш сайт", siteLine: "Сайт и его строительство", openSite: "Открыть сайт", openSiteHint: "публичные страницы элемента", building: "Строительство",
  siteSettings: "Настройки сайта", siteSettingsHint: "название, меню, языки, вход", domain: "Домен", domainHint: "адрес и понятное имя",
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
  design: "Дизайн",
  designRow: {
    hint: "навыки, бриф, прототипы",
    none: "навыки для сравнения не выбраны",
    chosen: "отобрано {n} из 5",
    ready: "отобрано {n} из 5 · готово {r}",
    approved: "утверждён: {name}",
  },
}

const ALL: Record<string, BuildUi> = { en, ru }
export const buildUi = (lang: string): BuildUi => ALL[lang] ?? en
