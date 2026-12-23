// Words of «План» and «Дела» (core step 1006-4; the stills agreed on 2026-12-18 and 2026-12-23, Telegram 2538, 3955). `en` is the base, `ru` the
// translation; the server picks one language. The words of the day itself — tg/_components/tg-day.i18n.ts.
import type { RoadBy } from "../../../_components/tg-road-door.client"
import type { Plural } from "../../../_libs/words"

export type DayUi = {
  home: string; plan: string; deeds: string
  reading: string; failed: string; again: string; emptyAhead: string; emptyPast: string
  dial: { first: string; prev: string; next: string; last: string; now: string; toNow: string; scale: string }
  /** the matter under the needle: `about` — its minutes were never said, so the end is a guess */
  now: string; until: string; about: string; beside: string; besideHere: string; done: string; notDone: string; chat: string; open: string
  free: string; freeHint: string; next: string; moved: string
  timeless: string; timelessMany: Plural; timelessTitle: string; timelessLine: string
  faces: { label: string; chat: string; artifact: string; map: string }
  when: string; where: string; more: Plural; artFailed: string; artUnknown: string; talkNone: string; talkFailed: string
  /** the road to the matter's place, as «Дорога» counts it; `rough` — by a straight line */
  way: { label: string; minutes: Plural; by: Record<RoadBy, string>; rough: string; google: string; load: string; loadHint: string }
}

const en: DayUi = {
  home: "Home", plan: "Plan", deeds: "Matters",
  reading: "Reading the day…", failed: "The day was not read", again: "Once more", emptyAhead: "Nothing is planned for this day", emptyPast: "There was nothing on this day",
  dial: { first: "The first matter", prev: "The matter before", next: "The next matter", last: "The last matter", now: "now", toNow: "back to now", scale: "The scale of the day" },
  now: "now", until: "until {t}", about: "{a}, until about {b}", beside: "{n} more beside", besideHere: "{n} more at this time", done: "Done", notDone: "It did not work. Try again", chat: "To the chat", open: "Open",
  free: "Free", freeHint: "Nothing at this hour", next: "Next: {m}", moved: "Moved: {t}",
  timeless: "No time set: {m}", timelessMany: { one: "No time set: {n} matter", other: "No time set: {n} matters" }, timelessTitle: "No time set", timelessLine: "for this day, whenever it suits",
  faces: { label: "The faces of the matter", chat: "Chat", artifact: "Artifacts", map: "Maps" },
  when: "When:", where: "Where:", more: { one: "{n} more artifact", other: "{n} more artifacts" }, artFailed: "The artifact did not open", artUnknown: "This screen cannot draw «{tool}»", talkNone: "No talk yet. Write the first words", talkFailed: "The talk was not read",
  way: { label: "The road to the matter", minutes: { one: "{n} minute", other: "{n} minutes" }, by: { car: "by car", foot: "on foot", bicycle: "by bicycle" }, rough: "roughly, in a straight line", google: "Open in Google Maps", load: "Load the map of these places", loadHint: "Then the streets stand here" },
}

const ru: DayUi = {
  home: "Главная", plan: "План", deeds: "Дела",
  reading: "Читаю день…", failed: "День не прочитался", again: "Ещё раз", emptyAhead: "На этот день ничего не задумано", emptyPast: "В этот день ничего не было",
  dial: { first: "Первое дело", prev: "Предыдущее дело", next: "Следующее дело", last: "Последнее дело", now: "сейчас", toNow: "вернуться к сейчас", scale: "Шкала дня" },
  now: "сейчас", until: "до {t}", about: "{a}, примерно до {b}", beside: "рядом ещё {n}", besideHere: "В это же время ещё {n}", done: "Выполнено", notDone: "Не вышло. Попробуй ещё раз", chat: "В чат", open: "Открыть",
  free: "Свободно", freeHint: "Дел на этот час нет", next: "Дальше: {m}", moved: "Перенесено: {t}",
  timeless: "Без времени: {m}", timelessMany: { one: "Без времени: {n} дело", few: "Без времени: {n} дела", many: "Без времени: {n} дел", other: "Без времени: {n} дела" }, timelessTitle: "Без времени", timelessLine: "на этот день, когда удобно",
  faces: { label: "Лица дела", chat: "Чат", artifact: "Артефакты", map: "Карты" },
  when: "Когда:", where: "Где:", more: { one: "Ещё {n} артефакт", few: "Ещё {n} артефакта", many: "Ещё {n} артефактов", other: "Ещё {n} артефакта" }, artFailed: "Артефакт не открылся", artUnknown: "Этот экран не умеет рисовать «{tool}»", talkNone: "Разговора ещё нет. Напиши первым", talkFailed: "Разговор не прочитался",
  way: { label: "Дорога к делу", minutes: { one: "{n} минута", few: "{n} минуты", many: "{n} минут", other: "{n} минуты" }, by: { car: "на машине", foot: "пешком", bicycle: "на велосипеде" }, rough: "примерно, по прямой", google: "Открыть в Google Maps", load: "Загрузить карту этих мест", loadHint: "И здесь встанут улицы" },
}

const ALL: Record<string, DayUi> = { en, ru }
export const dayUi = (lang: string): DayUi => ALL[lang] ?? en
