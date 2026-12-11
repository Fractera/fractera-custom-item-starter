// Words of «Telegram-боты» (core step 951). `en` is the base, `ru` the translation; the server picks one language.
export type BotsUi = { title: string; line: string; note: string }

const en: BotsUi = { title: "Telegram bots", line: "The element's bots in Telegram", note: "Today the element has one bot — its agent's. Ask the agent in the chat to connect it if it is not connected yet." }
const ru: BotsUi = { title: "Telegram-боты", line: "Боты элемента в Telegram", note: "Сегодня у элемента один бот — бот его агента. Если он ещё не подключён, попросите агента в чате." }

const ALL: Record<string, BotsUi> = { en, ru }
export const botsUi = (lang: string): BotsUi => ALL[lang] ?? en
