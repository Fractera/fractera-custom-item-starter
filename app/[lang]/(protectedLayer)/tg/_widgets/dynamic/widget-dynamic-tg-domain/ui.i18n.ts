// Words of «Домен» of the Mini App (core step 951-4). `en` is the base, `ru` the translation; the server picks one language.
export type DomainUi = {
  title: string; line: string; loading: string; failed: string; actFailed: string
  now: string; nowHint: string; noAddress: string; noAddressHint: string
  name: string; placeholder: string; checking: string; free: string; taken: string; badShape: string; rename: string; renaming: string; renameNote: string
  moving: string; movingHint: string; close: string
  own: string; ownFoot: string; ownNone: string; ownHome: string
  states: Record<"ready" | "waiting" | "taken" | "current", string>; sure: string; connecting: string; connected: string; records: string
  /** the core's refusals in words; an unknown one is shown as it came */
  reasons: Record<string, string>
}

const en: DomainUi = {
  title: "Domain", line: "Where the site lives on the internet", loading: "Loading…", failed: "Not loaded: {reason}", actFailed: "Not done: {reason}",
  now: "Now", nowHint: "the site opens at this address", noAddress: "No address yet", noAddressHint: "connect the node's domain in the panel first",
  name: "A readable name", placeholder: "for example, my-shop", checking: "Checking…", free: "The name is free", taken: "The name is taken. Free: {names}", badShape: "Latin letters, digits and hyphens, from a letter",
  rename: "Change the name", renaming: "Changing…", renameNote: "The old address stops opening. The site restarts for a moment, the button in Telegram updates itself.",
  moving: "Moving to the new address", movingHint: "Close this window and open it again with the bot's button in a minute.", close: "Close",
  own: "Your own domain", ownFoot: "These are the domains already added in the node's panel. A new one is added there too.",
  ownNone: "No free domains in the node's panel yet", ownHome: "Your own domain is connected on a dedicated server. On a home computer the element lives at the node's address.",
  states: { ready: "free — connect", waiting: "waits for its name servers", taken: "used by another element", current: "connected — disconnect" },
  sure: "tap again", connecting: "Connecting…", connected: "Done: the site opens on the new address once its records reach the internet.", records: "Add at your registrar:",
  reasons: {
    root: "This site stands on the node's own domain — its name is the domain itself.", "no-zone": "The node has no domain yet — connect it in the panel first.",
    moving: "The site is already moving to a new address — wait a minute.", "deploy-running": "A roll-out is running — wait until it ends.",
    "preview-open": "A preview waits in the panel — accept or reject it there first.", "agent-on": "The agent is working now. Write «turn off» to it in the chat, then come back.",
    taken: "This name is taken already.", "bad-shape": "Latin letters, digits and hyphens, from a letter.", same: "This is the name already.", "not-born": "This element's address is set by the node.",
    "domains-on-server-only": "Your own domain is connected only on a dedicated server.", "no-core": "The node does not answer — try later.", "core-silent": "The node did not answer — try in a minute.",
    waiting: "The domain still waits for its name servers.", "cloudflare-error": "Cloudflare did not answer — try in a minute.", "dns-failed": "The domain's records were not written — try again.",
  },
}

const ru: DomainUi = {
  title: "Домен", line: "Где сайт живёт в интернете", loading: "Загрузка…", failed: "Не загрузилось: {reason}", actFailed: "Не получилось: {reason}",
  now: "Сейчас", nowHint: "сайт открывается по этому адресу", noAddress: "Адреса пока нет", noAddressHint: "сначала подключите домен узла в панели",
  name: "Понятное имя", placeholder: "например, moy-magazin", checking: "Проверяю…", free: "Имя свободно", taken: "Имя занято. Свободны: {names}", badShape: "Латинские буквы, цифры и дефис, первая — буква",
  rename: "Сменить имя", renaming: "Меняю…", renameNote: "Прежний адрес перестанет открываться. Сайт ненадолго перезапустится, кнопка в Telegram обновится сама.",
  moving: "Переезжаем на новый адрес", movingHint: "Закройте это окно и через минуту откройте снова кнопкой бота.", close: "Закрыть",
  own: "Свой домен", ownFoot: "Здесь домены, уже добавленные в панели узла. Новый домен добавляется там же.",
  ownNone: "Свободных доменов в панели узла пока нет", ownHome: "Свой домен подключается на выделенном сервере. На домашнем компьютере элемент живёт на адресе узла.",
  states: { ready: "свободен — подключить", waiting: "ждёт серверов имён", taken: "занят другим элементом", current: "подключён — отключить" },
  sure: "ещё раз", connecting: "Подключаю…", connected: "Готово: сайт откроется на новом адресе, когда записи домена дойдут до интернета.", records: "Добавьте у регистратора:",
  reasons: {
    root: "Этот сайт стоит на домене самого узла — его имя и есть домен.", "no-zone": "У узла ещё нет домена — сначала подключите его в панели.",
    moving: "Сайт уже переезжает на новый адрес — подождите минуту.", "deploy-running": "Идёт выкатка — дождитесь её конца.",
    "preview-open": "В панели ждёт предпросмотр — сначала примите или отклоните его там.", "agent-on": "Агент сейчас работает. Напишите ему в чат «выключить» и вернитесь сюда.",
    taken: "Это имя уже занято.", "bad-shape": "Латинские буквы, цифры и дефис, первая — буква.", same: "Это имя и так стоит.", "not-born": "Адрес этого элемента задаёт узел.",
    "domains-on-server-only": "Свой домен подключается только на выделенном сервере.", "no-core": "Узел не отвечает — попробуйте позже.", "core-silent": "Узел не ответил — попробуйте через минуту.",
    waiting: "Домен ещё ждёт серверов имён.", "cloudflare-error": "Cloudflare не ответил — попробуйте через минуту.", "dns-failed": "Записи домена не записались — попробуйте ещё раз.",
  },
}

const ALL: Record<string, DomainUi> = { en, ru }
export const domainUi = (lang: string): DomainUi => ALL[lang] ?? en
