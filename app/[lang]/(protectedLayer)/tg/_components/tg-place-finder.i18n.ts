// Words of the place finder — a place by words, by a finger on the map or by the phone (core step 996-2; the still Roma agreed, `7-add.png`).
// `en` is the base, `ru` the translation; the server picks one language.
export type PlaceFinderUi = {
  field: string; clear: string; searching: string; own: string; found: string; guess: string; onMap: string; chosen: string; point: string; noAddress: string; awayFrom: string
  here: string; hereHint: string; hereWait: string; hereGot: string; hereBare: string; denied: string; unavailable: string; settings: string
  tap: string; fix: string; choose: string; mapOf: string
  why: { "not-found": string; "no-area": string; "no-area-named": string; "link-unreadable": string; wait: string; silent: string; none: string }
  noMap: string; load: string; notDrawn: string; notGiven: string
  /** 1010: their own words that hold it — a head of its own; in place of «there is no such place», with the map's name and without */
  told: string; toldInstead: string; toldBare: string
}

const en: PlaceFinderUi = {
  field: "A name or an address", clear: "Clear", searching: "Looking on your map…", own: "Your places", found: "Found on your map", guess: "Is it this one?", onMap: "On the map", chosen: "Chosen",
  point: "A point on the map", noAddress: "No address here", awayFrom: "{m} away",
  here: "I am here now", hereHint: "I take the point from the phone", hereWait: "Asking the phone…", hereGot: "The phone gave the point, ±{m} m", hereBare: "The phone gave the point",
  denied: "This bot has no access to your location. Allow it in the settings, or find the place on the map.", unavailable: "The phone does not know where it is. Find the place on the map.", settings: "Open the settings",
  tap: "Tap the map, and the point stands under your finger.", fix: "Not there? Tap the map, and the point moves under your finger.", choose: "Several of them. Choose yours in the list, or tap the map.", mapOf: "The map: {name}",
  why: {
    "not-found": "There is no such place on your map. Write it another way, or tap the map.", "no-area": "This place needs a map nobody loaded yet.", "no-area-named": "This place needs one more map: {name}.",
    "link-unreadable": "This link gives no point. Write the name or the address.", wait: "The map is still getting ready for the search. Try in a minute.",
    silent: "Geochron does not answer now, try in a minute. Your places are in their place.", none: "This computer has no Geochron yet, and it looks places up. Tell me «I need maps» in the chat, and I will order it.",
  },
  noMap: "There is no map of your area yet. Load it, and a place is found by words and by a finger.", load: "Load the map", notDrawn: "This phone cannot draw the map. A place is still found by words.", notGiven: "The map does not open now. A place is still found by words.",
  told: "You told me", toldInstead: "The map «{name}» has no such place. But you once told me:", toldBare: "The map has no such place. But you once told me:",
}

const ru: PlaceFinderUi = {
  field: "Название или адрес", clear: "Стереть", searching: "Ищу на твоей карте…", own: "Твои места", found: "Нашёл на твоей карте", guess: "Похоже на это?", onMap: "На карте", chosen: "Выбрано",
  point: "Точка на карте", noAddress: "Адреса здесь нет", awayFrom: "в {m}",
  here: "Я сейчас здесь", hereHint: "Возьму точку с телефона", hereWait: "Спрашиваю телефон…", hereGot: "Точку дал телефон, ±{m} м", hereBare: "Точку дал телефон",
  denied: "У этого бота нет доступа к геопозиции. Разреши его в настройках или найди место на карте.", unavailable: "Телефон не знает, где он. Найди место на карте.", settings: "Открыть настройки",
  tap: "Ткни в карту, и точка встанет под палец.", fix: "Не там? Ткни в карту, и точка переедет под палец.", choose: "Таких несколько. Выбери своё в списке или ткни в карту.", mapOf: "Карта: {name}",
  why: {
    "not-found": "На твоей карте такого нет. Напиши иначе или ткни в карту.", "no-area": "Для этого места нужна карта, которую ещё никто не загрузил.", "no-area-named": "Для этого места нужна ещё одна карта: {name}.",
    "link-unreadable": "Из этой ссылки точку не достать. Напиши название или адрес.", wait: "Карта ещё готовится к поиску. Попробуй через минуту.",
    silent: "Геохрон сейчас не отвечает, попробуй через минуту. Твои места целы.", none: "На этом компьютере ещё нет Геохрона, а места ищет он. Скажи мне в чате «нужны карты», и я его закажу.",
  },
  noMap: "Карты твоего района ещё нет. Загрузи её, и место найдётся словами и пальцем.", load: "Загрузить карту", notDrawn: "Этот телефон не рисует карту. Словами место всё равно найдётся.", notGiven: "Карта сейчас не открывается. Словами место всё равно найдётся.",
  told: "Ты рассказывал", toldInstead: "На карте «{name}» такого нет. Зато ты однажды рассказывал:", toldBare: "На карте такого нет. Зато ты однажды рассказывал:",
}

const ALL: Record<string, PlaceFinderUi> = { en, ru }
export const placeFinderUi = (lang: string): PlaceFinderUi => ALL[lang] ?? en
