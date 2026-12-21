// Words of «Новое место» — the window of the place question (core step 993-9; Roma, Telegram 3426, 3440). `en` is the base, `ru` the
// translation; the server picks one language.
export type PlaceNewUi = {
  title: string; loading: string; close: string; name: string; nameHint: string; save: string
  hereLine: string; hereAsk: string; hereWait: string; accuracy: string; denied: string; unavailable: string; settings: string
  mapLine: string; mapTap: string; mapStub: string; mapPicked: string
  noTitle: string; noLine: string; savedTitle: string; savedLine: string
  doneTitle: string; doneLine: string; none: string; noneLine: string; failed: string; again: string
}

const en: PlaceNewUi = {
  title: "New place", loading: "Loading…", close: "Close", name: "What to call it", nameHint: "for example, Leroy Merlin Adeje", save: "Save the place",
  hereLine: "Your phone gives the point where you are now.", hereAsk: "Take my location", hereWait: "Asking the phone…",
  accuracy: "Your point · ±{m} m", denied: "Location is off for this bot.", unavailable: "The phone does not give a location here.", settings: "Open the settings",
  mapLine: "Mark the place on the map.", mapTap: "Tap the place on the map", mapStub: "The map is a placeholder for now: any tap gives the same test point.", mapPicked: "The point is marked",
  noTitle: "Not saving it", noLine: "I will not ask about this place again.",
  savedTitle: "Saved: {name}", savedLine: "It is among your places now and marks this step of the matter.",
  doneTitle: "Already answered", doneLine: "This question has its answer.",
  none: "No such question", noneLine: "It is gone, or it belongs to another element.", failed: "Not done: {reason}", again: "Try again",
}

const ru: PlaceNewUi = {
  title: "Новое место", loading: "Загружаю…", close: "Закрыть", name: "Как назвать", nameHint: "например, Leroy Merlin Adeje", save: "Сохранить место",
  hereLine: "Телефон даст точку, где вы сейчас.", hereAsk: "Взять моё местоположение", hereWait: "Спрашиваю телефон…",
  accuracy: "Ваша точка · ±{m} м", denied: "Геопозиция для этого бота выключена.", unavailable: "Телефон здесь не даёт геопозицию.", settings: "Открыть настройки",
  mapLine: "Отметьте место на карте.", mapTap: "Нажмите на место на карте", mapStub: "Пока карта — заглушка: любой тап даёт одну и ту же тестовую точку.", mapPicked: "Точка отмечена",
  noTitle: "Не запоминаю", noLine: "Про это место больше не спрошу.",
  savedTitle: "Сохранено: {name}", savedLine: "Теперь оно среди ваших мест и отмечено на этом шаге дела.",
  doneTitle: "Уже отвечено", doneLine: "На этот вопрос ответ уже есть.",
  none: "Нет такого вопроса", noneLine: "Его нет, или он принадлежит другому элементу.", failed: "Не получилось: {reason}", again: "Ещё раз",
}

export const placeNewUi = (lang: string): PlaceNewUi => (lang === "ru" ? ru : en)
