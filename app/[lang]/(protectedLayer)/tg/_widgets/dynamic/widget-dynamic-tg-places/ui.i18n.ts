// Words of «Мои места» (core step 996-3; Roma, 2026-12-22, the still `6-places.png`; 3741–3746: several homes, and whose a place is). `en` is the
// base, `ru` the translation; the server picks one language.
import type { Plural } from "../../../_libs/words"

type ByKind = { home: string; work: string; other: string }
export type PlacesUi = {
  title: string; back: string; loading: string; count: Plural; none: string; search: string; nothing: string
  daily: string; rest: string; fromYou: string; mapOf: string; add: string; foot: string; footTwo: string
  noHome: string; noHomeHint: string; noWork: string; noWorkHint: string; sharedMark: string
  name: string; what: string; kinds: ByKind; shared: string; sharedHint: string; theirs: string
  fix: string; asking: string; save: string; drop: string; dropNote: string; failed: string
}

const en: PlacesUi = {
  title: "My places", back: "Maps", loading: "Looking at your places…", count: { one: "{n} place", other: "{n} places" }, none: "None yet", search: "Search my places", nothing: "None of your places is called that.",
  daily: "Every day", rest: "The others", fromYou: "from you", mapOf: "The map of your places", add: "Add a place", foot: "Only you see your places. A place stays with you even without its map.", footTwo: "Only you see a place of yours until you open it to everyone here. It stays with you even without its map.",
  noHome: "Home", noHomeHint: "Show where your day begins and ends", noWork: "Work", noWorkHint: "If you go to one on weekdays", sharedMark: "Seen by all here",
  name: "Name", what: "What it is to you", kinds: { home: "Home", work: "Work", other: "Other" }, shared: "Everyone here sees it", sharedHint: "A home for two, the children's school", theirs: "Another person of this HQ opened this place to everyone.",
  fix: "Tap the map, and the point moves under your finger.", asking: "Looking at what is there…", save: "Save", drop: "Delete the place", dropNote: "Your matters remember where they were, even without it.", failed: "Not done. Try again in a minute.",
}

const ru: PlacesUi = {
  title: "Мои места", back: "Карты", loading: "Смотрю твои места…", count: { one: "{n} место", few: "{n} места", many: "{n} мест", other: "{n} места" }, none: "Пока ни одного", search: "Поиск по моим местам", nothing: "Среди твоих мест такого нет.",
  daily: "Каждый день", rest: "Остальные", fromYou: "от тебя", mapOf: "Карта твоих мест", add: "Добавить место", foot: "Твои места видишь только ты. Место остаётся с тобой, даже если удалить его карту.", footTwo: "Своё место видишь только ты, пока не откроешь его всем. Оно остаётся с тобой, даже если удалить его карту.",
  noHome: "Дом", noHomeHint: "Покажи, где начинается и кончается твой день", noWork: "Работа", noWorkHint: "Если ездишь на неё по будням", sharedMark: "Видят все в Штабе",
  name: "Название", what: "Что это для тебя", kinds: { home: "Дом", work: "Работа", other: "Другое" }, shared: "Видят все в этом Штабе", sharedHint: "Дом на двоих, школа детей", theirs: "Это место открыл для всех другой человек этого Штаба.",
  fix: "Ткни в карту, и точка переедет под палец.", asking: "Смотрю, что там…", save: "Сохранить", drop: "Удалить место", dropNote: "Дела помнят, где они были, и без него.", failed: "Не получилось. Попробуй через минуту.",
}

const ALL: Record<string, PlacesUi> = { en, ru }
export const placesUi = (lang: string): PlacesUi => ALL[lang] ?? en
