// Words of «План», «Дела» and «Карта дня» (core steps 1006-4, 1006-6; the stills agreed on 2026-12-18 and 2026-12-23, Telegram 2538, 3955). `en` is the base, `ru` the
// translation; the server picks one language. The words of the day itself — tg/_components/tg-day.i18n.ts.
import type { RoadBy } from "../../../_components/tg-road-door.client"
import { type DoneUi, doneUi } from "../../../_components/tg-done-form.i18n"
import type { Plural } from "../../../_libs/words"

export type DayUi = {
  home: string; plan: string; deeds: string
  reading: string; failed: string; again: string; emptyAhead: string; emptyPast: string
  dial: { first: string; prev: string; next: string; last: string; now: string; toNow: string; scale: string }
  /** the matter under the needle: `about` — its minutes were never said, so the end is a guess */
  now: string; until: string; about: string; beside: string; besideHere: string; form: DoneUi; do: string; notDone: string; chat: string; open: string
  free: string; freeHint: string; next: string; moved: string
  timeless: string; timelessMany: Plural; timelessTitle: string; timelessLine: string
  faces: { label: string; chat: string; artifact: string; map: string }
  when: string; where: string; more: Plural; artFailed: string; artUnknown: string; talkNone: string; talkFailed: string
  /** the road to the matter's place, as «Дорога» counts it; `rough` — by a straight line */
  way: { label: string; minutes: Plural; by: Record<RoadBy, string>; rough: string; google: string; load: string; loadHint: string }
  /** «Можно проще» — what would make the day lighter; its own words come from the door */
  offer: { head: string; accept: string; leave: string; done: string; back: string; was: string }
  /** «Карта дня»: `{d}` — a length of time, `{t}` — an hour, `{m}` — a matter, `{p}` — a place */
  map: {
    title: string; counting: string; rough: string
    leave: string; leaveNow: string; in: string; to: string; toHome: string
    fits: string; tightest: string; exact: string; late: Plural; lateLong: string; thin: string; thinHint: string; at: string
    order: string; go: string; goHome: string; back: string; until: string; about: string; why: string; whyBare: string; less: string
    same: string; itself: string; span: string; closed: string
    off: string; noPlace: string; noTime: string; nowhere: string; nowhereHint: string
    /** a day behind has no advice; `road` — it is too late to set off in time: the plan has the person on the way */
    nowherePast: string; road: string; by: string
    /** on foot nobody «выезжает»: these three stand in place of their namesakes */
    walk: { leave: string; leaveNow: string; go: string }
    noHome: string; noHomeHint: string; silent: string; noEngine: string; noRoads: string; again: string; noStreets: string; line: string; traffic: string; change: string
  }
}

const en: DayUi = {
  home: "Home", plan: "Plan", deeds: "Matters",
  reading: "Reading the day…", failed: "The day was not read", again: "Once more", emptyAhead: "Nothing is planned for this day", emptyPast: "There was nothing on this day",
  dial: { first: "The first matter", prev: "The matter before", next: "The next matter", last: "The last matter", now: "now", toNow: "back to now", scale: "The scale of the day" },
  now: "now", until: "until {t}", about: "{a}, until about {b}", beside: "{n} more beside", besideHere: "{n} more at this time", form: doneUi("en"), do: "Mark done", notDone: "It did not work. Try again", chat: "To the chat", open: "Open",
  free: "Free", freeHint: "Nothing at this hour", next: "Next: {m}", moved: "Moved: {t}",
  timeless: "No time set: {m}", timelessMany: { one: "No time set: {n} matter", other: "No time set: {n} matters" }, timelessTitle: "No time set", timelessLine: "for this day, whenever it suits",
  faces: { label: "The faces of the matter", chat: "Chat", artifact: "Artifacts", map: "Maps" },
  when: "When:", where: "Where:", more: { one: "{n} more artifact", other: "{n} more artifacts" }, artFailed: "The artifact did not open", artUnknown: "This screen cannot draw «{tool}»", talkNone: "No talk yet. Write the first words", talkFailed: "The talk was not read",
  way: { label: "The road to the matter", minutes: { one: "{n} minute", other: "{n} minutes" }, by: { car: "by car", foot: "on foot", bicycle: "by bicycle" }, rough: "roughly, in a straight line", google: "Open in Google Maps", load: "Load the map of these places", loadHint: "Then the streets stand here" },
  offer: { head: "It can be simpler", accept: "Accept", leave: "No, thanks", done: "Done", back: "Undo", was: "was" },
  map: {
    title: "Day map", counting: "Counting the roads…", rough: "about {d}",
    leave: "Leave at {t}", leaveNow: "Time to leave", in: "in {d}", to: "{d} to {p}", toHome: "{d}, the way home",
    fits: "You make it everywhere", tightest: "The tightest gap: {d}", exact: "One gap is to the minute", late: { one: "{n} minute short", other: "{n} minutes short" }, lateLong: "{d} short", thin: "Just in time", thinHint: "{a} to spare: {m}, {t}", at: "{m}, {t}",
    order: "In order", go: "leave, {d} on the way", goHome: "home, {d} on the way", back: "At home", until: "{p}, until {t}", about: "{p}, until about {t}", why: "{m} until {t}, the road {d} and {s} to spare", whyBare: "{m} until {t}, the road {d}", less: "{a} to spare, not {b}",
    same: "At the same time", itself: "runs without you, until {t}", span: "{a}–{b}", closed: "{w}, done",
    off: "Not on the map", noPlace: "{t}, no place", noTime: "no time set", nowhere: "Nowhere to go", nowhereHint: "Give a matter its place, and the road stands here", nowherePast: "There were no trips",
    road: "On the way", by: "{p}, by {t}", walk: { leave: "Leave at {t}", leaveNow: "Time to leave", go: "leave, {d} on the way" },
    noHome: "Mark your home", noHomeHint: "The road from home and back", silent: "Geochron is silent", noEngine: "There is no Geochron on this node", noRoads: "The order of the day, no roads", again: "Once more",
    noStreets: "There is no map of these places, so I count by a straight line.", line: "Counted roughly, in a straight line.", traffic: "The map knows no traffic.", change: "Change",
  },
}

const ru: DayUi = {
  home: "Главная", plan: "План", deeds: "Дела",
  reading: "Читаю день…", failed: "День не прочитался", again: "Ещё раз", emptyAhead: "На этот день ничего не задумано", emptyPast: "В этот день ничего не было",
  dial: { first: "Первое дело", prev: "Предыдущее дело", next: "Следующее дело", last: "Последнее дело", now: "сейчас", toNow: "вернуться к сейчас", scale: "Шкала дня" },
  now: "сейчас", until: "до {t}", about: "{a}, примерно до {b}", beside: "рядом ещё {n}", besideHere: "В это же время ещё {n}", form: doneUi("ru"), do: "Выполнить", notDone: "Не вышло. Попробуй ещё раз", chat: "В чат", open: "Открыть",
  free: "Свободно", freeHint: "Дел на этот час нет", next: "Дальше: {m}", moved: "Перенесено: {t}",
  timeless: "Без времени: {m}", timelessMany: { one: "Без времени: {n} дело", few: "Без времени: {n} дела", many: "Без времени: {n} дел", other: "Без времени: {n} дела" }, timelessTitle: "Без времени", timelessLine: "на этот день, когда удобно",
  faces: { label: "Лица дела", chat: "Чат", artifact: "Артефакты", map: "Карты" },
  when: "Когда:", where: "Где:", more: { one: "Ещё {n} артефакт", few: "Ещё {n} артефакта", many: "Ещё {n} артефактов", other: "Ещё {n} артефакта" }, artFailed: "Артефакт не открылся", artUnknown: "Этот экран не умеет рисовать «{tool}»", talkNone: "Разговора ещё нет. Напиши первым", talkFailed: "Разговор не прочитался",
  way: { label: "Дорога к делу", minutes: { one: "{n} минута", few: "{n} минуты", many: "{n} минут", other: "{n} минуты" }, by: { car: "на машине", foot: "пешком", bicycle: "на велосипеде" }, rough: "примерно, по прямой", google: "Открыть в Google Maps", load: "Загрузить карту этих мест", loadHint: "И здесь встанут улицы" },
  offer: { head: "Можно проще", accept: "Принять", leave: "Не надо", done: "Готово", back: "Вернуть", was: "было" },
  map: {
    title: "Карта дня", counting: "Считаю дороги…", rough: "примерно {d}",
    leave: "Выезжай в {t}", leaveNow: "Пора выезжать", in: "через {d}", to: "{d} в пути, {p}", toHome: "{d} в пути, домой",
    fits: "Всё успеваешь", tightest: "Самый тесный переход: {d}", exact: "Один переход минута в минуту", late: { one: "Не хватает {n} минуты", few: "Не хватает {n} минут", many: "Не хватает {n} минут", other: "Не хватает {n} минуты" }, lateLong: "Не хватает {d}", thin: "Впритык", thinHint: "Запас {a}: {m}, {t}", at: "{m}, {t}",
    order: "По порядку", go: "выехать, {d} в пути", goHome: "домой, {d} в пути", back: "Дома", until: "{p}, до {t}", about: "{p}, примерно до {t}", why: "{m} до {t}, дорога {d} и запас {s}", whyBare: "{m} до {t}, дорога {d}", less: "запас {a} вместо {b}",
    same: "В это же время", itself: "идёт без тебя, до {t}", span: "{a}–{b}", closed: "{w}, закрыто",
    off: "Не попали на карту", noPlace: "{t}, места нет", noTime: "времени нет", nowhere: "Ехать некуда", nowhereHint: "Назови делу место, и здесь встанет дорога", nowherePast: "Поездок не было",
    road: "В дороге", by: "{p}, к {t}", walk: { leave: "Выходи в {t}", leaveNow: "Пора выходить", go: "выйти, {d} в пути" },
    noHome: "Отметь свой дом", noHomeHint: "Дорога от дома и домой", silent: "Геохрон молчит", noEngine: "На этом узле нет Геохрона", noRoads: "Порядок дня без дорог", again: "Ещё раз",
    noStreets: "Карты этих мест нет, поэтому считаю по прямой.", line: "Считаю примерно, по прямой.", traffic: "Пробок карта не знает.", change: "Изменить",
  },
}

const ALL: Record<string, DayUi> = { en, ru }
export const dayUi = (lang: string): DayUi => ALL[lang] ?? en
