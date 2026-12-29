// Words of the Mini App's «Настройки» — what the element knows about itself (node step 821; the owner, Telegram 412). `en` base, `ru`.
import type { Plural } from "../../../_libs/words"
import type { BrowserRowUi } from "./browser-row.client"
import type { MapsRowUi } from "./maps-row.client"

export type SettingsUi = {
  title: string; line: string; soon: string; how: string
  /** 951: «Приложения» (a kind with no app lives here) and «Гаджеты» (each opens the window «Скоро») */
  apps: string; kinds: Record<string, string>; noApps: string; gadgets: string; gadgetRows: Record<string, string>; gadgetHint: string
  instruction: string; instructionEmpty: string; owner: string; ownerHint: string; project: string; empty: string
  skills: string; skillsN: Plural; subscriptions: string; noSubscriptions: string; example: string; until: string; mcp: string; noMcp: string
  /** 927: the row into «Ключи» */
  keys: string; keysHint: string
  /** core step 996: the row into «Карты» and what its quiet line says */
  maps: MapsRowUi
  browser: BrowserRowUi
  /** core step 1036-5: the group of the person's clock; its own words — `_components/tg-clock.i18n.ts` */
  clock: string
}

const en: SettingsUi = {
  title: "Settings", line: "{n} of 6 filled", soon: "soon", how: "Any part changes by your words to the agent in the chat.",
  apps: "Apps", kinds: { telegram: "Telegram apps", android: "Android apps", ios: "iOS apps" }, noApps: "none yet",
  gadgets: "Gadgets", gadgetRows: { glasses: "Smart glasses", headphones: "Headphones", phone: "Phone — answering machine" }, gadgetHint: "soon — what it will do",
  instruction: "The element's instruction", instructionEmpty: "empty — the agent writes what only this element does",
  owner: "About the owner", ownerHint: "whose app this is", project: "About the project", empty: "empty",
  skills: "Skills", skillsN: { one: "{n} skill", other: "{n} skills" }, subscriptions: "Subscriptions", noSubscriptions: "none yet",
  example: "none yet — an example: {names}", until: "until {date}", mcp: "MCP connectors", noMcp: "none",
  keys: "Keys", keysHint: "third-party keys — enter or replace in a secure form",
  browser: { title: "Browser", hint: "sites in your Chrome, by your word", works: "On, checked {ago}", off: "Off", why: { forbidden: "Off", chrome_closed: "Chrome on the laptop is closed", away: "The laptop is asleep or offline", no_extension: "The extension is missing", not_seen: "Signed in with another account", choose: "Choose which one", claude_limit: "Claude's limit is used up" } },
  clock: "Clock",
  maps: { title: "Maps", hint: "streets drawn by your own node", none: "None yet", loading: "Loading {name}", many: { one: "{n} map", other: "{n} maps" }, line: "{maps}, {size}" },
}

const ru: SettingsUi = {
  title: "Настройки", line: "заполнено {n} из 6", soon: "скоро", how: "Любую часть можно изменить словами агенту в чате.",
  apps: "Приложения", kinds: { telegram: "Telegram-приложения", android: "Android-приложения", ios: "iOS-приложения" }, noApps: "пока ни одного",
  gadgets: "Гаджеты", gadgetRows: { glasses: "Умные очки", headphones: "Наушники", phone: "Телефон — автоответчик" }, gadgetHint: "скоро — что он будет уметь",
  instruction: "Инструкция элемента", instructionEmpty: "пусто — агент запишет, что делает только этот элемент",
  owner: "О владельце", ownerHint: "чьё это приложение", project: "О проекте", empty: "пусто",
  skills: "Навыки", skillsN: { one: "{n} навык", few: "{n} навыка", many: "{n} навыков", other: "{n} навыка" },
  subscriptions: "Подписки", noSubscriptions: "пока нет", example: "пока нет — пример: {names}", until: "до {date}",
  mcp: "MCP-коннекторы", noMcp: "нет",
  keys: "Ключи", keysHint: "сторонние ключи — ввести или заменить в защищённой форме",
  browser: { title: "Браузер", hint: "сайты в вашем Chrome, по вашей просьбе", works: "Включён, проверен {ago}", off: "Выключен", why: { forbidden: "Выключен", chrome_closed: "Chrome на ноутбуке закрыт", away: "Ноутбук спит или без сети", no_extension: "Нет расширения", not_seen: "Вход под другим аккаунтом", choose: "Выберите, какой", claude_limit: "Лимит Claude исчерпан" } },
  clock: "Часы",
  maps: { title: "Карты", hint: "улицы рисует твой узел", none: "Пока ни одной", loading: "Загружается {name}", many: { one: "{n} карта", few: "{n} карты", many: "{n} карт", other: "{n} карты" }, line: "{maps}, {size}" },
}

const ALL: Record<string, SettingsUi> = { en, ru }
export const settingsUi = (lang: string): SettingsUi => ALL[lang] ?? en
