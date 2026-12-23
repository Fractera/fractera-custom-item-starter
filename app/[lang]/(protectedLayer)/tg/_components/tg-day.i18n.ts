// Words of a day in the Mini App (core step 1006-3; the stills agreed 2026-12-23, Telegram 3935, 3955): the calendar beside the day, what the home's
// three tiles say of it, the offer of an empty day — the home and the three screens say the same. `en` is the base, `ru` the translation.
import type { Plural } from "../_libs/words"

export type TgDayUi = {
  pick: string; back: string; legend: string; next: string; prev: string
  /** what the tiles say: `on` — runs at this minute, `then` — the next one of today, `first` — of a day ahead */
  on: string; then: string; first: string; closed: string; noTime: string; empty: string; matters: Plural; itself: Plural; none: string; places: Plural; nowhere: string
  /** an empty day: the offer, its line, and the question the bot asks in the chat */
  plan: string; planHint: string; planAsk: string
}

const en: TgDayUi = {
  pick: "Another day", back: "Today", legend: "something is planned for this day", next: "Next month", prev: "Previous month",
  on: "on until {t}", then: "next at {t}", first: "first at {t}", closed: "{n} of {of} done", noTime: "no time set", empty: "empty so far",
  matters: { one: "{n} matter", other: "{n} matters" }, itself: { one: "{n} runs by itself", other: "{n} run by themselves" }, none: "none",
  places: { one: "{n} place", other: "{n} places" }, nowhere: "nowhere to go",
  plan: "Plan this day", planHint: "Say in the chat what you have in mind", planAsk: "What do you have in mind for this day?",
}

const ru: TgDayUi = {
  pick: "Другой день", back: "Сегодня", legend: "на этот день что-то задумано", next: "Следующий месяц", prev: "Предыдущий месяц",
  on: "идёт до {t}", then: "дальше в {t}", first: "первое в {t}", closed: "закрыто {n} из {of}", noTime: "без времени", empty: "пока пусто",
  matters: { one: "{n} дело", few: "{n} дела", many: "{n} дел", other: "{n} дела" },
  itself: { one: "{n} идёт само", few: "{n} идут сами", many: "{n} идут сами", other: "{n} идут сами" }, none: "ни одного",
  places: { one: "{n} место", few: "{n} места", many: "{n} мест", other: "{n} места" }, nowhere: "ехать некуда",
  plan: "Запланировать этот день", planHint: "Скажи в чате, что задумал", planAsk: "Что задумал на этот день?",
}

const ALL: Record<string, TgDayUi> = { en, ru }
export const tgDayUi = (lang: string): TgDayUi => ALL[lang] ?? en
