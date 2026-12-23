// Words of the day's question (core step 1009): the window its buttons open, `tg/day/<id>`. `en` is the base, `ru` the translation; the server
// picks one language. The reason itself and the outcome come worded from the door — lib/day/fit-words.mjs, the same words as in the chat.
export type DayAskUi = {
  title: string; loading: string; failed: string; again: string; close: string; none: string; noneLine: string
  /** `{h}` — an hour */
  set: string; others: string; off: string; shift: string; keep: string; back: string; ok: string; gone: string; behind: string
}

const en: DayAskUi = {
  title: "The hour of a matter", loading: "Opening…", failed: "It did not work: {reason}", again: "Once more", close: "Close", none: "This question is gone", noneLine: "The matter has another hour, or it is closed.",
  set: "Move to {h}", others: "You also make it at", off: "I will leave at {h}", shift: "If its hour can be moved", keep: "Leave {h}", back: "Back to {h}", ok: "Done", gone: "Decided already", behind: "That hour is behind already. Choose another one.",
}
const ru: DayAskUi = {
  title: "Время дела", loading: "Открываю…", failed: "Не вышло: {reason}", again: "Ещё раз", close: "Закрыть", none: "Этот вопрос уже снят", noneLine: "У дела другое время, или оно закрыто.",
  set: "Поставить на {h}", others: "Ещё успеваешь в", off: "Выеду в {h}", shift: "Если время можно сдвинуть", keep: "Оставить {h}", back: "Вернуть {h}", ok: "Готово", gone: "Уже решено", behind: "Этот час уже прошёл. Выбери другой.",
}

const ALL: Record<string, DayAskUi> = { en, ru }
export const dayAskUi = (lang: string): DayAskUi => ALL[lang] ?? en
