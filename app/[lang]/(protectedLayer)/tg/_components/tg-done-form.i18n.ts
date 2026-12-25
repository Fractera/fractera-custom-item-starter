// The words of «Выполнить» that asks first (core step 1011-15; Roma, 2026-12-25, Telegram 4506). `en` is the base, `ru` the translation; the dictionaries of the screens carry them to the browser.
// `{at}` — the day and the hour of the thing, `{now}` — of this phone, `{t}` — when it was closed.
export type DoneUi = { ask: string; when: string; only: string; yes: string; no: string; undo: string; did: string; back: string; doneAt: string; done: string }

const en: DoneUi = {
  ask: "Mark this as done?", when: "It is set for {at}, and now it is {now}.", only: "Now it is {now}.", yes: "Confirm", no: "Cancel",
  undo: "Bring it back to work?", did: "It was marked as done on {t}.", back: "Bring back", doneAt: "Done {t}", done: "Done",
}
const ru: DoneUi = {
  ask: "Выполнить эту задачу?", when: "Это задача на {at}, а сейчас {now}.", only: "Сейчас {now}.", yes: "Подтвердить", no: "Отменить",
  undo: "Вернуть задачу в работу?", did: "Она отмечена выполненной {t}.", back: "Вернуть", doneAt: "Выполнено {t}", done: "Выполнено",
}

const ALL: Record<string, DoneUi> = { en, ru }
export const doneUi = (lang: string): DoneUi => ALL[lang] ?? en
