// Words of «Новое место» — the window of the place question (core step 993-9; Roma, Telegram 3426, 3440) and the one opened from «Мои места»
// (996-2). `en` is the base, `ru` the translation; the server picks one language. The finder's words — tg/_components/tg-place-finder.i18n.ts.
type ByKind = { home: string; work: string; other: string }
export type PlaceNewUi = {
  title: string; loading: string; name: string; nameHint: string; save: string; saveNew: string
  near: string; nearHome: string; nearAside: string; usedTitle: string; usedLine: string
  pickPlace: string; pickDistance: string; pickSaved: string; pickNote: string; pickUse: string
  noTitle: string; noLine: string; savedTitle: string; savedLine: string
  doneTitle: string; doneLine: string; none: string; noneLine: string; failed: string; again: string
  list: string; line: string; titles: ByKind; kinds: ByKind; keep: ByKind
}

const en: PlaceNewUi = {
  title: "New place", loading: "Loading…", name: "Name", nameHint: "What shall I call it?", save: "Save the place", saveNew: "Save as a new place",
  near: "Your places nearby", nearHome: "Your places near home", nearAside: "within {km} km", usedTitle: "Marked: {name}", usedLine: "The matter is marked with your place, nothing new was saved.",
  pickPlace: "Place", pickDistance: "Distance", pickSaved: "Saved",
  pickNote: "The matter «{matter}» will be marked with this place. No new place is written.", pickUse: "Mark the matter with this place",
  noTitle: "Not saving it", noLine: "I will not ask about this place again.",
  savedTitle: "Saved: {name}", savedLine: "It is among your places now and marks this step of the matter.",
  doneTitle: "Already answered", doneLine: "This question has its answer.",
  none: "No such question", noneLine: "It is gone, or it belongs to another element.", failed: "Not done: {reason}", again: "Try again",
  list: "My places", line: "By words or by a finger on the map",
  titles: { home: "Your home", work: "Your work", other: "New place" }, kinds: { home: "Home", work: "Work", other: "" },
  keep: { home: "Save my home", work: "Save my work", other: "Save to my places" },
}

const ru: PlaceNewUi = {
  title: "Новое место", loading: "Загружаю…", name: "Название", nameHint: "Как назвать это место?", save: "Сохранить место", saveNew: "Сохранить как новое место",
  near: "Твои места рядом", nearHome: "Твои места рядом с домом", nearAside: "до {km} км", usedTitle: "Отмечено: {name}", usedLine: "Дело отмечено твоим местом, новое не создано.",
  pickPlace: "Место", pickDistance: "Расстояние", pickSaved: "Сохранено",
  pickNote: "Дело «{matter}» отметится этим местом. Новое место не создаётся.", pickUse: "Отметить дело этим местом",
  noTitle: "Не запоминаю", noLine: "Про это место больше не спрошу.",
  savedTitle: "Сохранено: {name}", savedLine: "Теперь оно среди твоих мест и отмечено на этом шаге дела.",
  doneTitle: "Уже отвечено", doneLine: "На этот вопрос ответ уже есть.",
  none: "Нет такого вопроса", noneLine: "Его нет, или он принадлежит другому элементу.", failed: "Не получилось: {reason}", again: "Ещё раз",
  list: "Мои места", line: "Словами или пальцем по карте",
  titles: { home: "Твой дом", work: "Твоя работа", other: "Новое место" }, kinds: { home: "Дом", work: "Работа", other: "" },
  keep: { home: "Сохранить дом", work: "Сохранить работу", other: "Сохранить в мои места" },
}

export const placeNewUi = (lang: string): PlaceNewUi => (lang === "ru" ? ru : en)
