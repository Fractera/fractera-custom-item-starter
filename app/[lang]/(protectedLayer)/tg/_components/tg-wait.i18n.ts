// Words of the Mini App's two carousels and the card's window (core step 893-9). `en` base, `ru` translation; the screen passes one
// language to the island as a prop — the island imports only the type.
export type TgWaitUi = {
  notices: string; kinds: Record<"key" | "link" | "ask" | "cmd", string>; nkinds: Record<string, string>
  actKey: string; actOpen: string; actClaim: string; actPage: string; checking: string; claimNote: string; againWas: string
  copy: string; copied: string; keyLead: string; keyWhere: string; keyInBot: string; understood: string; closed: string; failed: string
  /** Roma, 2026-12-17 (Telegram 2112): a notice about a matter opens it by a button, never by its long address */
  toProject: string
  /** 918-8 (Roma, Telegram 4102): every card's standard form — a comment, the voice, photos and documents */
  answerLabel: string; commentLabel: string; answerHint: string; commentHint: string; actAnswer: string; answerEmpty: string
  attach: string; removeFile: string; filesMax: string; fileTooBig: string; fileFailed: string
  /** core step 945 (the owner of the node, Telegram 239, the mock he accepted): the checklist of linked steps; the cards behind this one */
  stepOf: string; moreAfter: string
  /** core step 1015 (Roma, Telegram 4857): the questions about matters and the letters in the same row; `letter`, `till`, `draft`, `ready` — the words of a row (`lib/waits/face.ts`) */
  question: string; letter1: string; answer: string; none: string; moreWaits: string; letter: string; till: string; draft: string; ready: string
}

const en: TgWaitUi = {
  notices: "Notices · {n}", kinds: { key: "🔑 Key", link: "🔗 Link", ask: "✋ Request", cmd: "💻 Command" },
  nkinds: { reminder: "⏰ Reminder", memory: "🟢 Deep memory", work: "⚙️ Working process", missed: "⚠️ An entry did not run", load: "📊 Node load" },
  actKey: "Enter the key", actOpen: "Open", actClaim: "I did it — check", actPage: "Open the page", checking: "Checking…",
  claimNote: "The card closes by itself once the element's agent has checked the result. The press alone never closes it.", againWas: "Not done",
  copy: "Copy", copied: "Copied", keyLead: "The key goes straight into the node's secure form — past the chat, past the agents; no model ever sees it.",
  keyWhere: "Where to get it", keyInBot: "Open the form with «🔒 Enter here, in Telegram» under the bot's message — this Mini App was opened too long ago.",
  understood: "Got it", closed: "✓ Done — the card is closed", failed: "Not done: {reason}", toProject: "To the project",
  answerLabel: "Your answer", commentLabel: "A comment — if you wish", answerHint: "Write or dictate the answer — it reaches the agent with the press",
  commentHint: "Write, dictate or attach a file — it reaches the agent with the press", actAnswer: "Send the answer",
  answerEmpty: "Write the answer or attach a file first.", attach: "Attach a photo or a document", removeFile: "Remove {name}",
  filesMax: "Five files at most.", fileTooBig: "«{name}» is larger than 7 MB.", fileFailed: "«{name}» was not attached: {reason}",
  stepOf: "step {n} of {of}", moreAfter: "After this one — {n} more",
  question: "✋ Question", letter1: "✉️ Letter", answer: "Answer", none: "Nothing waits — all done ✓", moreWaits: "{n} more wait for you", letter: "{who} waits for an answer", till: "by {day}", draft: "The answer: {who}", ready: "ready, it needs your “yes”",
}

const ru: TgWaitUi = {
  notices: "Уведомления · {n}", kinds: { key: "🔑 Ключ", link: "🔗 Ссылка", ask: "✋ Просьба", cmd: "💻 Команда" },
  nkinds: { reminder: "⏰ Напоминание", memory: "🟢 Глубокая память", work: "⚙️ Рабочий процесс", missed: "⚠️ Запись не сработала", load: "📊 Нагрузка узла" },
  actKey: "Ввести ключ", actOpen: "Открыть", actClaim: "Я выполнил — проверить", actPage: "Открыть страницу", checking: "Проверяю…",
  claimNote: "Карточка закроется сама, когда агент элемента проверит результат. Само нажатие её не закрывает.", againWas: "Не получилось",
  copy: "Скопировать", copied: "Скопировано", keyLead: "Ключ уйдёт прямо в защищённую форму узла — мимо чата и мимо агентов, ни одна модель его не видит.",
  keyWhere: "Где взять", keyInBot: "Откройте форму кнопкой «🔒 Ввести здесь, в Telegram» под сообщением бота: это мини-приложение открыто слишком давно.",
  understood: "Понятно", closed: "✓ Готово — карточка закрыта", failed: "Не получилось: {reason}", toProject: "В проект",
  answerLabel: "Ваш ответ", commentLabel: "Комментарий — по желанию", answerHint: "Напишите или надиктуйте ответ — он придёт агенту вместе с нажатием",
  commentHint: "Напишите, надиктуйте или приложите файл — придёт агенту вместе с нажатием", actAnswer: "Отправить ответ",
  answerEmpty: "Сначала напишите ответ или приложите файл.", attach: "Приложить фото или документ", removeFile: "Убрать {name}",
  filesMax: "Не больше пяти файлов.", fileTooBig: "«{name}» больше 7 МБ.", fileFailed: "«{name}» не приложен: {reason}",
  stepOf: "шаг {n} из {of}", moreAfter: "После этой — ещё {n}",
  question: "✋ Вопрос", letter1: "✉️ Письмо", answer: "Ответить", none: "Ничего не ждёт — всё сделано ✓", moreWaits: "Ещё {n} ждут вас", letter: "{who} ждёт ответа", till: "до {day}", draft: "Ответ: {who}", ready: "готов, нужно ваше «да»",
}

const ALL: Record<string, TgWaitUi> = { en, ru }
export const tgWaitUi = (lang: string): TgWaitUi => ALL[lang] ?? en
