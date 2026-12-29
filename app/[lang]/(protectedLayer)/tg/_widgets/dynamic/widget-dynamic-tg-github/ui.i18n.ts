// Words of the Mini App's GitHub — the element's repository (core step 929). `en` base, `ru` translation.
import type { Plural } from "../../../_libs/words"

export type GithubUi = {
  title: string; line: string; loading: string; failed: string; actFailed: string
  repo: string; changes: string; branch: string
  none: string; noneHint: string; connecting: string; connect: string; connectNote: string
  /** core step 938-5: the row «Свой ключ элемента» (mocks approved on card 7684a62f) */
  key: string; keyOwn: string; keyOwnHint: string; keyNodeHint: string; keyNone: string; keyUntil: string; keyForever: string; keyExpired: string
  keyFirst: string; opening: string; inBot: string; openFailed: string
  unsent: string; fresh: string; lastPush: string; never: string; nothing: string; checking: string
  commits: Plural; send: string; sending: string; sendNote: Plural; allSent: string; pulled: Plural; upToDate: string
  /** the core's refusals in words; an unknown one is shown as it came */
  reasons: Record<string, string>
}

const en: GithubUi = {
  title: "GitHub", line: "the element's repository", loading: "Loading…", failed: "Not loaded: {reason}", actFailed: "Not done: {reason}",
  repo: "Repository", changes: "Changes", branch: "branch main",
  none: "Not connected", noneHint: "the code lives only on the node's machine", connecting: "Connecting…",
  connect: "Connect GitHub", connectNote: "The node creates a private repository on your GitHub",
  key: "GitHub key", keyOwn: "The element's own key", keyOwnHint: "the element's own key", keyNodeHint: "the node's shared key works for now",
  keyNone: "none", keyUntil: "until {date}", keyForever: "no end date", keyExpired: "expired",
  keyFirst: "A key first: press the row «The element's own key»", opening: "opening…",
  inBot: "Open this screen from the bot's button — the form needs Telegram's sign.", openFailed: "The form did not open: {reason}",
  unsent: "Not sent", fresh: "New on GitHub", lastPush: "Last sent", never: "never", nothing: "none", checking: "checking…",
  commits: { one: "{n} commit", other: "{n} commits" }, send: "Send to GitHub", sending: "Sending…",
  sendNote: { one: "{n} change goes to the element's repository", other: "{n} changes go to the element's repository" },
  allSent: "Everything is on GitHub", pulled: { one: "Taken: {n} commit from GitHub", other: "Taken: {n} commits from GitHub" }, upToDate: "Nothing new on GitHub",
  reasons: {
    "not-connected": "The repository is not connected.", "auth-failed": "GitHub did not accept the node's key for this repository.",
    "repo-not-found": "GitHub does not find this repository.", rejected: "GitHub has commits this element does not have — take what is new first.",
    "needs-workflow": "The node's GitHub key may not change workflow files.", "commit-failed": "The edits could not be committed.",
    dirty: "The element has edits not committed — they must be committed first.", diverged: "The element and GitHub went different ways — ask the agent in the chat.",
    "no-node-token": "The node has no GitHub key yet.", "no-token": "A GitHub key first.", "already-connected": "The repository is already connected.",
    "no-https": "The form opens only at the node's https address.",
  },
}

const ru: GithubUi = {
  title: "GitHub", line: "репозиторий элемента", loading: "Загрузка…", failed: "Не загрузилось: {reason}", actFailed: "Не получилось: {reason}",
  repo: "Репозиторий", changes: "Изменения", branch: "ветка main",
  none: "Не подключён", noneHint: "код живёт только там, где стоит узел", connecting: "Подключаю…",
  connect: "Подключить GitHub", connectNote: "Узел создаст приватный репозиторий на вашем GitHub",
  key: "Ключ GitHub", keyOwn: "Свой ключ элемента", keyOwnHint: "свой ключ элемента", keyNodeHint: "пока работает общий ключ узла",
  keyNone: "нет", keyUntil: "до {date}", keyForever: "бессрочный", keyExpired: "истёк",
  keyFirst: "Сначала ключ: нажмите строку «Свой ключ элемента»", opening: "открываю…",
  inBot: "Откройте этот экран кнопкой в боте — форме нужна подпись Telegram.", openFailed: "Форма не открылась: {reason}",
  unsent: "Не отправлено", fresh: "Новое на GitHub", lastPush: "Последняя отправка", never: "ни разу", nothing: "нет", checking: "проверяю…",
  commits: { one: "{n} коммит", few: "{n} коммита", many: "{n} коммитов", other: "{n} коммита" }, send: "Отправить в GitHub", sending: "Отправляю…",
  sendNote: { one: "{n} изменение уйдёт в репозиторий элемента", few: "{n} изменения уйдут в репозиторий элемента", many: "{n} изменений уйдут в репозиторий элемента", other: "{n} изменения уйдут в репозиторий элемента" },
  allSent: "Всё уже на GitHub", pulled: { one: "Забран {n} коммит с GitHub", few: "Забрано {n} коммита с GitHub", many: "Забрано {n} коммитов с GitHub", other: "Забрано {n} коммита с GitHub" }, upToDate: "На GitHub ничего нового",
  reasons: {
    "not-connected": "Репозиторий не подключён.", "auth-failed": "GitHub не принял ключ узла для этого репозитория.",
    "repo-not-found": "GitHub не находит этот репозиторий.", rejected: "На GitHub есть коммиты, которых нет у элемента, — сначала заберите новое.",
    "needs-workflow": "Ключу GitHub узла нельзя менять файлы workflow.", "commit-failed": "Не получилось сохранить правки коммитом.",
    dirty: "У элемента есть несохранённые правки — их сначала нужно сохранить коммитом.", diverged: "Элемент и GitHub разошлись — попросите агента в чате.",
    "no-node-token": "У узла ещё нет ключа GitHub.", "no-token": "Сначала ключ GitHub.", "already-connected": "Репозиторий уже подключён.",
    "no-https": "Форма открывается только по адресу https узла.",
  },
}

const ALL: Record<string, GithubUi> = { en, ru }
export const githubUi = (lang: string): GithubUi => ALL[lang] ?? en
