// Words of the Mini App's GitHub — the element's repository (core step 929). `en` base, `ru` translation.
import type { Plural } from "../../../_libs/words"

export type GithubUi = {
  title: string; line: string; loading: string; failed: string; actFailed: string
  repo: string; changes: string; branch: string
  none: string; noneHint: string; connecting: string; connect: string; connectNote: string; noToken: string
  unsent: string; fresh: string; lastPush: string; never: string; nothing: string; checking: string
  commits: Plural; send: string; sending: string; sendNote: Plural; allSent: string; pulled: Plural; upToDate: string
  /** the core's refusals in words; an unknown one is shown as it came */
  reasons: Record<string, string>
}

const en: GithubUi = {
  title: "GitHub", line: "the element's repository", loading: "Loading…", failed: "Not loaded: {reason}", actFailed: "Not done: {reason}",
  repo: "Repository", changes: "Changes", branch: "branch main",
  none: "Not connected", noneHint: "the code lives only on this computer", connecting: "Connecting…",
  connect: "Connect GitHub", connectNote: "The node creates a private repository on your GitHub",
  noToken: "The node has no GitHub key yet — it is added once in the control panel, then the button appears here.",
  unsent: "Not sent", fresh: "New on GitHub", lastPush: "Last sent", never: "never", nothing: "none", checking: "checking…",
  commits: { one: "{n} commit", other: "{n} commits" }, send: "Send to GitHub", sending: "Sending…",
  sendNote: { one: "{n} change goes to the element's repository", other: "{n} changes go to the element's repository" },
  allSent: "Everything is on GitHub", pulled: { one: "Taken: {n} commit from GitHub", other: "Taken: {n} commits from GitHub" }, upToDate: "Nothing new on GitHub",
  reasons: {
    "not-connected": "The repository is not connected.", "auth-failed": "GitHub did not accept the node's key for this repository.",
    "repo-not-found": "GitHub does not find this repository.", rejected: "GitHub has commits this element does not have — take what is new first.",
    "needs-workflow": "The node's GitHub key may not change workflow files.", "commit-failed": "The edits could not be committed.",
    dirty: "The element has edits not committed — they must be committed first.", diverged: "The element and GitHub went different ways — ask the agent in the chat.",
    "no-node-token": "The node has no GitHub key yet.", "already-connected": "The repository is already connected.",
  },
}

const ru: GithubUi = {
  title: "GitHub", line: "репозиторий элемента", loading: "Загрузка…", failed: "Не загрузилось: {reason}", actFailed: "Не получилось: {reason}",
  repo: "Репозиторий", changes: "Изменения", branch: "ветка main",
  none: "Не подключён", noneHint: "код живёт только на этом компьютере", connecting: "Подключаю…",
  connect: "Подключить GitHub", connectNote: "Узел создаст приватный репозиторий на вашем GitHub",
  noToken: "У узла ещё нет ключа GitHub — он вводится один раз в пульте, потом кнопка появится здесь.",
  unsent: "Не отправлено", fresh: "Новое на GitHub", lastPush: "Последняя отправка", never: "ни разу", nothing: "нет", checking: "проверяю…",
  commits: { one: "{n} коммит", few: "{n} коммита", many: "{n} коммитов", other: "{n} коммита" }, send: "Отправить в GitHub", sending: "Отправляю…",
  sendNote: { one: "{n} изменение уйдёт в репозиторий элемента", few: "{n} изменения уйдут в репозиторий элемента", many: "{n} изменений уйдут в репозиторий элемента", other: "{n} изменения уйдут в репозиторий элемента" },
  allSent: "Всё уже на GitHub", pulled: { one: "Забран {n} коммит с GitHub", few: "Забрано {n} коммита с GitHub", many: "Забрано {n} коммитов с GitHub", other: "Забрано {n} коммита с GitHub" }, upToDate: "На GitHub ничего нового",
  reasons: {
    "not-connected": "Репозиторий не подключён.", "auth-failed": "GitHub не принял ключ узла для этого репозитория.",
    "repo-not-found": "GitHub не находит этот репозиторий.", rejected: "На GitHub есть коммиты, которых нет у элемента, — сначала заберите новое.",
    "needs-workflow": "Ключу GitHub узла нельзя менять файлы workflow.", "commit-failed": "Не получилось сохранить правки коммитом.",
    dirty: "У элемента есть несохранённые правки — их сначала нужно сохранить коммитом.", diverged: "Элемент и GitHub разошлись — попросите агента в чате.",
    "no-node-token": "У узла ещё нет ключа GitHub.", "already-connected": "Репозиторий уже подключён.",
  },
}

const ALL: Record<string, GithubUi> = { en, ru }
export const githubUi = (lang: string): GithubUi => ALL[lang] ?? en
