// Words of the chat of a day and its windows (core step 1011-11; the drawings agreed 2026-12-24, Telegram 4270, 4285, 4293). `en` is the base, `ru` the translation; the server picks one language. The words of
// the planner itself — its questions, keys and cards — come from the engine (lib/engine).
export type PlanUi = {
  sides: { label: string; chat: string; artifact: string; map: string }
  placeholder: string; empty: string; emptyNote: string; emptyPast: string; emptyPastNote: string; thinking: string; toToday: string; earlier: string; failed: string; again: string
  /** `{m}` — the matter whose plan is being changed */
  changing: string; stopChanging: string
  notSent: string; noFiles: string; gone: string; nothing: string
  place: { home: string; work: string; name: string; spot: string; shop: string; line: string; back: string; what: string; field: string; hint: string; keep: string; cancel: string; add: string }
  shop: { why: string; bare: string; accept: string; decline: string; own: string }
  sheet: { byHour: string; noTime: string; done: string; none: string; free: string; foot: string }
}

const en: PlanUi = {
  sides: { label: "The sides of the day", chat: "Chat", artifact: "Artifact", map: "Map" },
  placeholder: "Press a button or just write…", empty: "What do you have in mind?", emptyNote: "Say it in your own words, I will ask the rest", emptyPast: "Nothing was planned here", emptyPastNote: "A day behind is only read", thinking: "Thinking…", toToday: "Write in today’s chat", earlier: "Show earlier",
  failed: "The chat was not read", again: "Once more", changing: "Changing: {m}", stopChanging: "Do not change", notSent: "It was not sent. Your words are still in the field", noFiles: "Photos and files are taken in the chat of a matter. Say it here in words", gone: "This is decided already", nothing: "Choose at least one",
  place: { home: "Where is your home?", work: "Where do you work?", name: "Where are you now?", spot: "Where will it be?", shop: "Your own shop", line: "An address, a name or a point on the map", back: "Back", what: "What is this place?", field: "Name", hint: "As you call it", keep: "Remember in «My places»", cancel: "Cancel", add: "Add" },
  shop: { why: "Why I offer it", bare: "Only by the map: I know nothing else about it", accept: "Accept", decline: "Decline", own: "You added it yourself" },
  sheet: { byHour: "By the hour", noTime: "No time set", done: "{n} of {of} done", none: "Nothing stands on this day yet", free: "What is agreed in the chat comes here by itself", foot: "A tick asks first, then closes the event or brings it back" },
}

const ru: PlanUi = {
  sides: { label: "Стороны дня", chat: "Чат", artifact: "Артефакт", map: "Карта" },
  placeholder: "Ответь кнопкой или напиши словами…", empty: "Что задумал?", emptyNote: "Скажи своими словами, остальное я спрошу", emptyPast: "Здесь ничего не планировали", emptyPastNote: "Прошедший день можно только читать", thinking: "Думаю…", toToday: "Писать в чат сегодня", earlier: "Показать раньше",
  failed: "Чат не прочитался", again: "Ещё раз", changing: "Меняем: {m}", stopChanging: "Не менять", notSent: "Не отправилось. Слова остались в поле", noFiles: "Фото и файлы принимает чат дела. Здесь скажи словами", gone: "Это уже решено", nothing: "Выбери хотя бы одно",
  place: { home: "Где твой дом?", work: "Где ты работаешь?", name: "Где ты сейчас?", spot: "Где это будет?", shop: "Свой магазин", line: "Адрес, название или точка на карте", back: "Назад", what: "Что это за место?", field: "Название", hint: "Как ты его называешь", keep: "Запомнить в «Моих местах»", cancel: "Отмена", add: "Добавить" },
  shop: { why: "Почему я это предложил", bare: "Только по карте: больше я о нём ничего не знаю", accept: "Принять", decline: "Отклонить", own: "Добавлено тобой" },
  sheet: { byHour: "По часам", noTime: "Без времени", done: "сделано {n} из {of}", none: "На этот день ещё ничего не назначено", free: "Что решится в чате, само встанет сюда", foot: "Галочка сначала спросит, потом закроет событие или вернёт его" },
}

const ALL: Record<string, PlanUi> = { en, ru }
export const planUi = (lang: string): PlanUi => ALL[lang] ?? en
