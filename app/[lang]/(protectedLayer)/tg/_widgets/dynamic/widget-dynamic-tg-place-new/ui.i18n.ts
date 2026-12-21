// Words of «Новое место» — the window of the place question (core step 993-9; Roma, Telegram 3426, 3440). `en` is the base, `ru` the
// translation; the server picks one language.
export type PlaceNewUi = {
  title: string; loading: string; close: string; name: string; where: string; pointHere: string; nameHint: string; save: string; saveNew: string
  hereLine: string; hereAsk: string; hereWait: string; accuracy: string; denied: string; unavailable: string; settings: string
  mapLine: string; mapTap: string; mapStub: string; mapPicked: string
  near: string; nearAside: string; usedTitle: string; usedLine: string
  search: string; found: string; nothing: string; farNote: string
  pickFromYou: string; pickFromMap: string; pickPlace: string; pickDistance: string; pickSaved: string; pickNote: string; pickUse: string
  noTitle: string; noLine: string; savedTitle: string; savedLine: string
  doneTitle: string; doneLine: string; none: string; noneLine: string; failed: string; again: string
}

const en: PlaceNewUi = {
  title: "New place", loading: "Loading…", close: "Close", name: "Name", where: "Where", pointHere: "My point now", nameHint: "for example, Leroy Merlin Adeje", save: "Save the place", saveNew: "Save as a new place",
  hereLine: "Your phone gives the point where you are now.", hereAsk: "Take my location", hereWait: "Asking the phone…",
  accuracy: "the phone gave it · ±{m} m", denied: "Location is off for this bot.", unavailable: "The phone does not give a location here.", settings: "Open the settings",
  mapLine: "Mark the place on the map.", mapTap: "Tap the place on the map", mapStub: "The map is a placeholder for now: any tap gives the same test point. The real map comes with Geochron.", mapPicked: "The point is marked",
  near: "Your places nearby", nearAside: "within {km} km", usedTitle: "Marked: {name}", usedLine: "The matter is marked with your place — nothing new was saved.",
  pickFromYou: "{m} from you", pickFromMap: "{m} from the point on the map", pickPlace: "Place", pickDistance: "Distance", pickSaved: "Saved",
  pickNote: "The matter «{matter}» will be marked with this place. No new place is written.", pickUse: "Mark the matter with this place",
  search: "Search my places", found: "Found", nothing: "None of your places is called that.", farNote: "Farther than 10 km — find the place by the search above.",
  noTitle: "Not saving it", noLine: "I will not ask about this place again.",
  savedTitle: "Saved: {name}", savedLine: "It is among your places now and marks this step of the matter.",
  doneTitle: "Already answered", doneLine: "This question has its answer.",
  none: "No such question", noneLine: "It is gone, or it belongs to another element.", failed: "Not done: {reason}", again: "Try again",
}

const ru: PlaceNewUi = {
  title: "Новое место", loading: "Загружаю…", close: "Закрыть", name: "Название", where: "Где", pointHere: "Моя точка сейчас", nameHint: "например, Leroy Merlin Adeje", save: "Сохранить место", saveNew: "Сохранить как новое место",
  hereLine: "Телефон даст точку, где вы сейчас.", hereAsk: "Взять моё местоположение", hereWait: "Спрашиваю телефон…",
  accuracy: "телефон дал её · ±{m} м", denied: "Геопозиция для этого бота выключена.", unavailable: "Телефон здесь не даёт геопозицию.", settings: "Открыть настройки",
  mapLine: "Отметьте место на карте.", mapTap: "Нажмите на место на карте", mapStub: "Пока карта — заглушка: любой тап даёт одну и ту же тестовую точку. Настоящая карта придёт с Геохроном.", mapPicked: "Точка отмечена",
  near: "Ваши места рядом", nearAside: "до {km} км", usedTitle: "Отмечено: {name}", usedLine: "Дело отмечено вашим местом, новое не создано.",
  pickFromYou: "{m} от вас", pickFromMap: "{m} от точки на карте", pickPlace: "Место", pickDistance: "Расстояние", pickSaved: "Сохранено",
  pickNote: "Дело «{matter}» отметится этим местом. Новое место не создаётся.", pickUse: "Отметить дело этим местом",
  search: "Поиск по моим местам", found: "Найдено", nothing: "Среди ваших мест такого нет.", farNote: "Дальше 10 км — найдите место поиском сверху.",
  noTitle: "Не запоминаю", noLine: "Про это место больше не спрошу.",
  savedTitle: "Сохранено: {name}", savedLine: "Теперь оно среди ваших мест и отмечено на этом шаге дела.",
  doneTitle: "Уже отвечено", doneLine: "На этот вопрос ответ уже есть.",
  none: "Нет такого вопроса", noneLine: "Его нет, или он принадлежит другому элементу.", failed: "Не получилось: {reason}", again: "Ещё раз",
}

export const placeNewUi = (lang: string): PlaceNewUi => (lang === "ru" ? ru : en)
