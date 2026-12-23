// Words of the Mini App's «Карты» — the street maps of the areas the person chose (core step 996, the cabin's part 1). The Russian words are the
// five stills Roma agreed (Telegram 3707–3712, 3722); `en` base. The sizes and the engine's reasons — lib/maps/words.mjs.
import type { Plural } from "../../../_libs/words"

export type MapsUi = {
  title: string; back: string; asking: string; noneYet: string; loadingLine: string; maps: Plural; manyLine: string
  ruleTitle: string; ruleText: string; field: string; clear: string; around: string; aroundHint: string; pointWait: string
  exact: string; exactRows: { icon: string; title: string; hint: string }[]
  searching: string; pick: string; pickAside: string; namesFrom: string; chosen: string; aroundTitle: string; aroundTown: string; aroundSize: string
  kinds: Record<string, string>; enough: Record<string, string>; smallest: string; moreIslands: string; moreAny: string
  load: string; loadBare: string; have: string; notFound: string; denied: string; unavailable: string; settings: string
  progress: string; queued: string; leftSoon: string; left: Plural; note: string; stop: string
  mine: string; dated: string; add: string; foot: string; mapOf: string
  failedRow: string; goneRow: string; again: string; drop: string; dropNote: string; stopNote: string
  silent: string; noEngine: string; refused: string
  about: string; places: string; home: string; work: string; more: string; placesCount: Plural; placesNone: string; road: string
}

const en: MapsUi = {
  title: "Maps", back: "Settings", asking: "Looking at what is here…", noneYet: "None yet", loadingLine: "Loading {name}",
  maps: { one: "{n} map", other: "{n} maps" }, manyLine: "{maps}, {size}",
  ruleTitle: "Choose the smallest area you usually stay in", ruleText: "An island, not the whole archipelago. A city, not the country. One more can be added any day.",
  field: "A city or an island", clear: "Clear", around: "The area around me", aroundHint: "I take the point from the phone", pointWait: "Asking the phone…",
  exact: "What becomes exact", exactRows: [
    { icon: "calendar-range", title: "The map of the day", hint: "Every point and the streets between them" },
    { icon: "gauge", title: "The road", hint: "By car, on foot, by bicycle" },
    { icon: "globe", title: "Finding an address", hint: "In words, right on your computer" },
  ],
  searching: "Searching and weighing…", pick: "How much you need", pickAside: "on the computer", namesFrom: "Place names: GeoNames, CC BY 4.0", chosen: "Chosen", aroundTitle: "Around me", aroundTown: "{name} and around", aroundSize: "About {km} by {km} km",
  kinds: { island: "The whole island", "island group": "The whole archipelago", city: "The city" },
  enough: { island: "If you usually stay on the island, it alone is enough.", city: "If you usually stay in the city, it alone is enough." },
  smallest: "Take the smallest one you usually stay in.", moreIslands: "Take all the islands only when you fly between them.", moreAny: "Another one can be added any day.",
  load: "Load {name}, {size}", loadBare: "Load {name}", have: "Already on your computer", notFound: "I found no such place. Write a bigger town nearby or an island, or take the area around you.",
  denied: "This bot has no access to your location. Allow it in the settings, or write a city or an island.", settings: "Open the settings", unavailable: "The phone does not know where it is. Write a city or an island.",
  progress: "{done} of {all}", queued: "waits for its turn", leftSoon: "under a minute left", left: { one: "a minute left", other: "{n} minutes left" },
  note: "You can close this. When the map is ready, I will write to you in the chat.", stop: "Stop",
  mine: "My maps", dated: "Data of {date}", add: "Add one more area", foot: "Works with no internet and no Google. Delete an area you do not need: its room on the computer is free at once.",
  mapOf: "The map: {name}", failedRow: "Did not load: {why}", goneRow: "Its file is not on this computer", again: "Load again", drop: "Delete the map",
  dropNote: "Its room on the computer is free at once. You can bring the map back any day.", stopNote: "The loading stops, nothing of it stays on the computer.",
  silent: "Geochron does not answer now, try in a minute. Your maps are in their place.",
  noEngine: "This computer has no Geochron yet, and it keeps the maps. Tell me «I need maps» in the chat, and I will order it.",
  refused: "Not loaded: {why}.",
  about: "What the maps know of you", places: "My places", home: "home", work: "work", more: "{n} more", placesCount: { one: "{n} place", other: "{n} places" }, placesNone: "Home, work and where you go", road: "The road",
}

const ru: MapsUi = {
  title: "Карты", back: "Настройки", asking: "Смотрю, что уже есть…", noneYet: "Пока ни одной", loadingLine: "Загружается {name}",
  maps: { one: "{n} карта", few: "{n} карты", many: "{n} карт", other: "{n} карты" }, manyLine: "{maps}, {size}",
  ruleTitle: "Выбери самый маленький район, за который обычно не выезжаешь", ruleText: "Остров, а не весь архипелаг. Город, а не страну. Добавить ещё один можно в любой день.",
  field: "Город или остров", clear: "Стереть", around: "Район вокруг меня", aroundHint: "Возьму точку с телефона", pointWait: "Спрашиваю телефон…",
  exact: "Что станет точным", exactRows: [
    { icon: "calendar-range", title: "Карта дня", hint: "Все точки и улицы между ними" },
    { icon: "gauge", title: "Дорога", hint: "На машине, пешком, на велосипеде" },
    { icon: "globe", title: "Поиск адреса", hint: "Словами, прямо на твоём компьютере" },
  ],
  searching: "Ищу и считаю вес…", pick: "Сколько тебе нужно", pickAside: "на компьютере", namesFrom: "Названия мест: GeoNames, CC BY 4.0", chosen: "Выбрано", aroundTitle: "Вокруг меня", aroundTown: "{name} и окрестности", aroundSize: "Примерно {km} на {km} км",
  kinds: { island: "Весь остров", "island group": "Весь архипелаг", city: "Город" },
  enough: { island: "Если с острова ты обычно не уезжаешь, хватит его одного.", city: "Если из города ты обычно не уезжаешь, хватит его одного." },
  smallest: "Бери самый маленький, за который обычно не выезжаешь.", moreIslands: "Все острова бери, только когда летаешь между ними.", moreAny: "Добавить ещё один можно в любой день.",
  load: "Загрузить {name}, {size}", loadBare: "Загрузить {name}", have: "Уже на твоём компьютере", notFound: "Такого места не нашёл. Напиши город побольше рядом или остров, либо возьми район вокруг себя.",
  denied: "У этого бота нет доступа к геопозиции. Разреши его в настройках или напиши город или остров.", settings: "Открыть настройки", unavailable: "Телефон не знает, где он. Напиши город или остров.",
  progress: "{done} из {all}", queued: "ждёт своей очереди", leftSoon: "меньше минуты",
  left: { one: "осталась минута", few: "осталось {n} минуты", many: "осталось {n} минут", other: "осталось {n} минуты" },
  note: "Можно закрыть. Когда карта будет готова, напишу тебе в чат.", stop: "Остановить",
  mine: "Мои карты", dated: "Данные от {date}", add: "Добавить ещё район", foot: "Работает без интернета и без Google. Лишний район удали: место на компьютере освободится сразу.",
  mapOf: "Карта: {name}", failedRow: "Не загрузилась: {why}", goneRow: "Её файла на компьютере нет", again: "Загрузить снова", drop: "Удалить карту",
  dropNote: "Место на компьютере освободится сразу. Вернуть карту можно в любой день.", stopNote: "Загрузка остановится, на компьютере ничего не останется.",
  silent: "Геохрон сейчас не отвечает, попробуй через минуту. Твои карты на месте.",
  noEngine: "На этом компьютере ещё нет Геохрона, а карты хранит он. Скажи мне в чате «нужны карты», и я его закажу.",
  refused: "Не загрузил: {why}.",
  about: "Что карты знают о тебе", places: "Мои места", home: "дом", work: "работа", more: "ещё {n}", placesCount: { one: "{n} место", few: "{n} места", many: "{n} мест", other: "{n} места" }, placesNone: "Дом, работа и куда ты ездишь", road: "Дорога",
}

const ALL: Record<string, MapsUi> = { en, ru }
export const mapsUi = (lang: string): MapsUi => ALL[lang] ?? en
