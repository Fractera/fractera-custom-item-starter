import type { PlateUi } from "./browser-plate.client"
import type { MailPlateUi } from "./mail-plate.client"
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
  /** 1015: the plate of the mail under it */
  mail: MailPlateUi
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
    off: "The browser is off", offText: "Turn it on and I can search and fill in forms on sites", on: "Turn on", turning: "Checking", broken: "The browser does not answer", choose: "Choose the browser", help: "Help",
    stand: { one: "{n} matter waits", other: "{n} matters wait" }, stale: "Close the app and open it again", silent: "I could not check it. Refresh the screen", failed: "It did not go through. Try again",
    works: "The browser is connected", checked: "Checked {ago}", checking: "Checking the browser…", checkingText: "It takes a few seconds",
    why: { forbidden: "It is off", chrome_closed: "Chrome on the laptop is closed", away: "The laptop is asleep or offline", no_extension: "The extension is missing", not_seen: "Signed in with another account", choose: "There are several under the new account", claude_limit: "Claude's limit is used up" },
  },
  mail: { none: "The mail is not connected", noneText: "Connect Gmail and I will tell you who waits for an answer", lost: "The mail is not read", lostText: "Google does not take the password any more. Give a new one", works: "The mail is connected" },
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
    off: "Браузер выключен", offText: "Включите, и я смогу искать и заполнять формы на сайтах", on: "Включить", turning: "Проверяю", broken: "Браузер не отвечает", choose: "Выберите браузер", help: "Помочь",
    stand: { one: "{n} дело стоит", few: "{n} дела стоят", many: "{n} дел стоят", other: "{n} дела стоят" }, stale: "Закройте приложение и откройте снова", silent: "Проверить не вышло. Обновите экран", failed: "Не вышло. Попробуйте ещё раз",
    works: "Браузер на связи", checked: "Проверено {ago}", checking: "Проверяю браузер…", checkingText: "Это несколько секунд",
    why: { forbidden: "Он выключен", chrome_closed: "Chrome на ноутбуке закрыт", away: "Ноутбук спит или без сети", no_extension: "Нет расширения", not_seen: "Вход под другим аккаунтом", choose: "Под новым аккаунтом их несколько", claude_limit: "Лимит Claude исчерпан" },
  },
  mail: { none: "Почта не подключена", noneText: "Подключите Gmail, и я скажу, кто ждёт ответа", lost: "Почта не читается", lostText: "Google больше не принимает пароль. Дайте новый", works: "Почта подключена" },
}

const ALL: Record<string, HomeUi> = { en, ru }
export const homeUi = (lang: string): HomeUi => ALL[lang] ?? en
