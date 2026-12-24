// Words of the planner's question (core step 1011-6): the window its buttons open, `tg/ask/<id>`. `en` is the base, `ru` the translation; the server picks one language. The question itself and its choices come
// worded from the door — lib/engine/questions.mjs, the same words as in the chat.
export type AskUi = {
  title: string; loading: string; taking: string; again: string; close: string; open: string; words: string; next: string
  /** `{reason}` — the door's own word */
  failed: string; none: string; noneLine: string; past: string; noHour: string
}

const en: AskUi = {
  title: "Planner", loading: "Opening…", taking: "Writing it down…", again: "Once more", close: "Close", open: "Open the matter", words: "Or just answer in the chat in your own words.", next: "I go on in the chat.",
  failed: "It did not work: {reason}", none: "Decided already", noneLine: "This question is answered. The matter keeps what was agreed.", past: "That hour is behind already. Choose another one.", noHour: "Nothing fits that day. Choose an hour yourself or write it in the chat.",
}
const ru: AskUi = {
  title: "Планировщик", loading: "Открываю…", taking: "Записываю…", again: "Ещё раз", close: "Закрыть", open: "Открыть дело", words: "Или просто ответь словами в чате.", next: "Продолжаю в чате.",
  failed: "Не вышло: {reason}", none: "Уже решено", noneLine: "На этот вопрос ты ответил. Что решили, записано в деле.", past: "Этот час уже прошёл. Выбери другой.", noHour: "На этот день ничего не подошло. Выбери час сам или напиши его в чате.",
}

const ALL: Record<string, AskUi> = { en, ru }
export const askUi = (lang: string): AskUi => ALL[lang] ?? en
