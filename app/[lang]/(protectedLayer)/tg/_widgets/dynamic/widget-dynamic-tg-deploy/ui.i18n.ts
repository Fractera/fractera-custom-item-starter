// Words of the Mini App's «Развёртывание» — what is on the element's site and what waits (core step 929). `en` base, `ru` translation.
import type { Plural } from "../../../_libs/words"

export type DeployUi = {
  title: string; line: string; loading: string; failed: string; actFailed: string
  onSite: string; waiting: string; previous: string; deployedAt: string; none: string; nothingWaits: string; noPrevious: string
  uncommitted: string; files: Plural
  deploy: string; deploying: string; deployNote: string; nothingToDeploy: string
  back: string; sure: string; rolled: string
  /** the core's refusals in words; an unknown one is shown as it came */
  reasons: Record<string, string>
}

const en: DeployUi = {
  title: "Deploy", line: "what is on the site and what waits", loading: "Loading…", failed: "Not loaded: {reason}", actFailed: "Not done: {reason}",
  onSite: "On the site", waiting: "Waiting", previous: "Earlier versions", deployedAt: "since {t}", none: "Nothing is built yet",
  nothingWaits: "Nothing waits — the site runs the latest version", noPrevious: "No earlier versions yet",
  uncommitted: "Edits not committed", files: { one: "{n} file", other: "{n} files" },
  deploy: "Roll out to the site", deploying: "Rolling out… 1–3 minutes", deployNote: "The site keeps working while the new version builds",
  nothingToDeploy: "Nothing to roll out",
  back: "go back", sure: "tap again", rolled: "Going back: the earlier version builds as a new one",
  reasons: {
    "already-running": "A roll-out is running already — wait a minute.", "deploy-running": "A roll-out is running — wait until it ends.",
    "preview-pending": "A preview of this element waits in the control panel — accept or reject it there first.",
    "no-elements": "This element is not installed yet.", "no-previous": "There is no earlier version to go back to.",
    "same-version": "This version is on the site already.", "not-in-history": "This version is not in the element's history.",
    "git-failed": "Git could not take this version.", "deploy-door-silent": "The node did not answer — try again in a minute.",
  },
}

const ru: DeployUi = {
  title: "Развёртывание", line: "что на сайте и что ждёт", loading: "Загрузка…", failed: "Не загрузилось: {reason}", actFailed: "Не получилось: {reason}",
  onSite: "На сайте", waiting: "Ждёт выкатки", previous: "Прежние версии", deployedAt: "с {t}", none: "Пока ничего не собрано",
  nothingWaits: "Ничего не ждёт — на сайте последняя версия", noPrevious: "Прежних версий пока нет",
  uncommitted: "Несохранённые правки", files: { one: "{n} файл", few: "{n} файла", many: "{n} файлов", other: "{n} файла" },
  deploy: "Выкатить на сайт", deploying: "Выкатываю… 1–3 минуты", deployNote: "Сайт работает, пока собирается новая версия",
  nothingToDeploy: "Выкатывать нечего",
  back: "откатить", sure: "ещё раз", rolled: "Откат: прежняя версия собирается как новая",
  reasons: {
    "already-running": "Выкатка уже идёт — подождите минуту.", "deploy-running": "Идёт выкатка — дождитесь её конца.",
    "preview-pending": "В пульте ждёт предпросмотр этого элемента — сначала примите или отклоните его там.",
    "no-elements": "Элемент ещё не установлен.", "no-previous": "Прежней версии для отката нет.",
    "same-version": "Эта версия уже на сайте.", "not-in-history": "Этой версии нет в истории элемента.",
    "git-failed": "Git не смог взять эту версию.", "deploy-door-silent": "Узел не ответил — попробуйте через минуту.",
  },
}

const ALL: Record<string, DeployUi> = { en, ru }
export const deployUi = (lang: string): DeployUi => ALL[lang] ?? en
