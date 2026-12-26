import type { PlateUi } from "./browser-plate.client"
import type { WaitsPlateUi } from "./waits-plate.client"
import type { TgGeoHintUi } from "../../../_components/tg-geo-hint.client"
import type { TgSearchUi } from "../../../_components/tg-search.client"
// Words of the Mini App's home screen (node step 821). `en` is the base, `ru` the translation; the server picks one language.
import type { Plural } from "../../../_libs/words"

export type HomeUi = {
  line: string; refresh: string; search: TgSearchUi; today: string; todayTasks: Plural; todayNone: string; next: string; calm: string
  agent: string
  sections: string; projects: string; projectsHint: string; directions: Plural; cron: string; cronTasks: Plural; cronNext: string
  /** 951: «Ваш сайт • Приложение» — one row; «Telegram-боты»; «Пользователи»; a kind of apps once it has one */
  site: string; siteHint: string; bots: string; users: string; usersHint: string; kinds: Record<string, string>; kindHint: Plural
  settings: string; settingsHint: string
  /** 987-0 (Roma, Telegram 2580): the three tiles of «Сегодня» (its title is `today`) */
  plan: string; planHint: string; deeds: string; deedsHint: string; dayMap: string; dayMapHint: string
  /** 918: «Geo» — the reminders by place */
  geo: string; geoHint: TgGeoHintUi
  /** 1012-2: the plate of the browser under «Сегодня» */
  browser: PlateUi
  /** 1015: «Ждут вас» — the plate under it */
  waits: WaitsPlateUi
}

const en: HomeUi = {
  line: "Element administration", refresh: "Refresh",
  search: { placeholder: "Find an element or a way to do it…", find: "Find", sending: "Sending…", sent: "Sent — the answer comes in the chat", short: "Write at least 3 characters.", failed: "It did not go through — try again." },
  today: "Today", todayTasks: { one: "{n} task today", other: "{n} tasks today" },
  todayNone: "No tasks today", next: "next at {time} — {name}", calm: "all is calm",
  agent: "Agent",
  sections: "Sections", projects: "Projects", projectsHint: "{directions} · {n} started", directions: { one: "{n} direction", other: "{n} directions" },
  cron: "Cron", cronTasks: { one: "{n} task", other: "{n} tasks" }, cronNext: "next today at {time}",
  site: "Your site • App", siteHint: "the site and its building", bots: "Telegram bots", users: "Users", usersHint: "accounts and roles",
  kinds: { telegram: "Telegram apps", android: "Android apps", ios: "iOS apps" }, kindHint: { one: "{n} app", other: "{n} apps" },
  settings: "Settings", settingsHint: "{n} of 6 filled",
  plan: "Plan", planHint: "the day by hours", deeds: "Matters", deedsHint: "what goes on now", dayMap: "Day map", dayMapHint: "where to go",
  geo: "Geo", geoHint: { idle: "reminders by place", none: "no reminders by place yet", count: { one: "{n} reminder", other: "{n} reminders" }, nearest: "the nearest {d} away" },
  browser: {
    off: "The browser is off", offText: "Turn it on and I can search and fill in forms on sites", on: "Turn on", turning: "Checking", broken: "The browser is unavailable", brokenText: "{why}, {n}", help: "Help",
    stand: { one: "{n} matter waits", other: "{n} matters wait" }, stale: "Close the app and open it again", failed: "It did not go through. Try again", works: "The browser is on", since: "Works since {at}",
    why: { forbidden: "It is off", chrome_closed: "Chrome on the laptop is closed", away: "The laptop is asleep or offline", no_extension: "The extension is missing", not_seen: "Signed in with another account", claude_limit: "Claude's limit is used up" },
  },
  waits: {
    title: "Waiting for you", matter: "The matter “{title}” waits for a decision", matters: { one: "{n} matter waits for a decision", other: "{n} matters wait for a decision" },
    reply: { one: "{who} waits for an answer to {what}", other: "{who} wait for an answer to {what}" }, post: ["a letter", "their letters"], act: { one: "{who} waits for you in the mail", other: "{who} wait for you in the mail" },
    crowd: ["", "", "two people", "three people", "four people", "five people", "six people", "seven people"], people: { one: "{n} person", other: "{n} people" }, more: "and {n} more",
  },
}

const ru: HomeUi = {
  line: "Администрирование элемента", refresh: "Обновить",
  search: { placeholder: "Найти элемент или способ…", find: "Найти", sending: "Отправляю…", sent: "Отправлено — ответ придёт в чат", short: "Напишите хотя бы 3 знака.", failed: "Не вышло — попробуйте ещё раз." },
  today: "Сегодня",
  todayTasks: { one: "{n} задача сегодня", few: "{n} задачи сегодня", many: "{n} задач сегодня", other: "{n} задачи сегодня" },
  todayNone: "Задач на сегодня нет", next: "ближайшая в {time} — {name}", calm: "всё спокойно",
  agent: "Агент",
  sections: "Разделы", projects: "Проекты", projectsHint: "{directions} · начато {n}",
  directions: { one: "{n} направление", few: "{n} направления", many: "{n} направлений", other: "{n} направления" },
  cron: "Cron", cronTasks: { one: "{n} задача", few: "{n} задачи", many: "{n} задач", other: "{n} задачи" }, cronNext: "ближайшая сегодня в {time}",
  site: "Ваш сайт • Приложение", siteHint: "сайт и его строительство", bots: "Telegram-боты", users: "Пользователи", usersHint: "учётные записи и роли",
  kinds: { telegram: "Telegram-приложения", android: "Android-приложения", ios: "iOS-приложения" },
  kindHint: { one: "{n} приложение", few: "{n} приложения", many: "{n} приложений", other: "{n} приложения" },
  settings: "Настройки", settingsHint: "заполнено {n} из 6",
  plan: "План", planHint: "день по часам", deeds: "Дела", deedsHint: "что идёт сейчас", dayMap: "Карта дня", dayMapHint: "куда ехать",
  geo: "Geo", geoHint: { idle: "напоминания по месту", none: "напоминаний по месту пока нет", count: { one: "{n} напоминание", few: "{n} напоминания", many: "{n} напоминаний", other: "{n} напоминания" }, nearest: "ближайшее в {d}" },
  browser: {
    off: "Браузер выключен", offText: "Включите, и я смогу искать и заполнять формы на сайтах", on: "Включить", turning: "Проверяю", broken: "Браузер недоступен", brokenText: "{why}, {n}", help: "Помочь",
    stand: { one: "{n} дело стоит", few: "{n} дела стоят", many: "{n} дел стоят", other: "{n} дела стоят" }, stale: "Закройте приложение и откройте снова", failed: "Не вышло. Попробуйте ещё раз", works: "Браузер включён", since: "Работает с {at}",
    why: { forbidden: "Он выключен", chrome_closed: "Chrome на ноутбуке закрыт", away: "Ноутбук спит или без сети", no_extension: "Нет расширения", not_seen: "Вход под другим аккаунтом", claude_limit: "Лимит Claude исчерпан" },
  },
  waits: {
    title: "Ждут вас", matter: "Дело «{title}» ждёт решения", matters: { one: "{n} дело ждёт решения", few: "{n} дела ждут решения", many: "{n} дел ждут решения", other: "{n} дела ждут решения" },
    reply: { one: "{who} ждёт ответа на {what}", other: "{who} ждут ответа на {what}" }, post: ["письмо", "письма"], act: { one: "{who} ждёт вас в почте", other: "{who} ждут вас в почте" },
    crowd: ["", "", "двое", "трое", "четверо", "пятеро", "шестеро", "семеро"], people: { one: "{n} человек", few: "{n} человека", many: "{n} человек", other: "{n} человека" }, more: "и ещё {n}",
  },
}

const ALL: Record<string, HomeUi> = { en, ru }
export const homeUi = (lang: string): HomeUi => ALL[lang] ?? en
