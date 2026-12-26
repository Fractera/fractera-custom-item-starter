// The words of the two rows that lead from the Mini App into the person's mail (core step 1015). `en` is the base, `ru` the translation.
import type { Plural } from "../_libs/words"

export type MailRowUi = { day: string; settings: string; hint: string; connect: string; off: string; letters: Plural; waits: string; nobody: string; none: string; reading: string }

const en: MailRowUi = { day: "The mail of today", settings: "Mail", hint: "your letters, by topic and by day", connect: "Not connected", off: "Turned off by you", letters: { one: "{n} letter", other: "{n} letters" }, waits: "{n}, {k} wait for you", nobody: "{n}, nobody waits for you", none: "No letters yet today", reading: "Reading your letters: {done} of {total}" }
const ru: MailRowUi = { day: "Почта за сегодня", settings: "Почта", hint: "ваши письма, по темам и по дням", connect: "Не подключена", off: "Отключена вами", letters: { one: "{n} письмо", few: "{n} письма", many: "{n} писем", other: "{n} письма" }, waits: "{n}, ждут вас: {k}", nobody: "{n}, никто не ждёт ответа", none: "Писем ещё не было", reading: "Читаю письма: {done} из {total}" }
export const mailRowUi = (lang: string): MailRowUi => (lang === "ru" ? ru : en)
