// Words of the Mini App's «Развёртывание» — what is on the element's site and what waits (core step 929). `en` base, `ru` translation.

export type DeployUi = {
  title: string; line: string; loading: string; failed: string
  onSite: string; waiting: string; previous: string; deployedAt: string; none: string; nothingWaits: string; noPrevious: string
  deploy: string; deploying: string; deployNote: string; nothingToDeploy: string
  back: string; sure: string; rolling: string; rolled: string
}

const en: DeployUi = {
  title: "Deploy", line: "what is on the site and what waits", loading: "Loading…", failed: "Not done: {reason}",
  onSite: "On the site", waiting: "Waiting", previous: "Earlier versions", deployedAt: "since {t}", none: "Nothing is built yet",
  nothingWaits: "Nothing waits — the site runs the latest version", noPrevious: "No earlier versions yet",
  deploy: "Roll out to the site", deploying: "Rolling out… 1–3 minutes", deployNote: "The site keeps working while the new version builds",
  nothingToDeploy: "Nothing to roll out",
  back: "go back", sure: "tap again", rolling: "going back…", rolled: "Going back: the old version builds as a new one",
}

const ru: DeployUi = {
  title: "Развёртывание", line: "что на сайте и что ждёт", loading: "Загрузка…", failed: "Не получилось: {reason}",
  onSite: "На сайте", waiting: "Ждёт выкатки", previous: "Прежние версии", deployedAt: "с {t}", none: "Пока ничего не собрано",
  nothingWaits: "Ничего не ждёт — на сайте последняя версия", noPrevious: "Прежних версий пока нет",
  deploy: "Выкатить на сайт", deploying: "Выкатываю… 1–3 минуты", deployNote: "Сайт работает, пока собирается новая версия",
  nothingToDeploy: "Выкатывать нечего",
  back: "откатить", sure: "ещё раз", rolling: "откатываю…", rolled: "Откат: прежняя версия собирается как новая",
}

const ALL: Record<string, DeployUi> = { en, ru }
export const deployUi = (lang: string): DeployUi => ALL[lang] ?? en
