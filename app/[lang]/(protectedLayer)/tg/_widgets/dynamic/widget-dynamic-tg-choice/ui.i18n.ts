// Words of a matter's start choice — the one-message window of the Mini App (node step 972; Roma, Telegram 1437, 1456, «В работу / Позже /
// Обсудить» — his «Да» 1459). `en` is the base, `ru` the translation; the server picks one language.
export type LaterId = "m30" | "h1" | "h4" | "tomorrow" | "week" | "month"
export type ChoiceUi = {
  title: string; loading: string; close: string; back: string; open: string
  work: string; later: string; talk: string; drop: string
  /** 993-16: «В работу» of a proposal in «Разработка элементов» — its matter designs a hand of its own on Opus max */
  workElement: string
  when: string; times: Record<LaterId, string>
  started: string; startedLine: string; queued: string; queuedLine: string; planned: string; plannedLine: string
  dropped: string; droppedLine: string
  decided: string; decidedLine: string; chosenWords: Record<"work" | "later" | "talk" | "drop", string>
  none: string; noneLine: string; failed: string; again: string
}

const en: ChoiceUi = {
  title: "How to start", loading: "Loading…", close: "Close", back: "Back", open: "💬 Open the matter",
  work: "▶️ Start now", later: "🗓 Later", talk: "💬 Discuss", drop: "🗑 Drop", workElement: "🧩 Develop the element",
  when: "When to start?",
  times: { m30: "in 30 minutes", h1: "in an hour", h4: "in 4 hours", tomorrow: "tomorrow at this time", week: "in a week", month: "in a month" },
  started: "Starting", startedLine: "The matter's executor has taken it · I will write when there is a result",
  queued: "In the queue", queuedLine: "The executor finishes another matter first, then takes this one",
  planned: "Set for {when}", plannedLine: "At that time the executor starts the work by itself",
  decided: "Already decided", decidedLine: "You chose «{choice}» — the matter goes on that way", chosenWords: { work: "Start now", later: "Later", talk: "Discuss", drop: "Drop" },
  dropped: "Dropped", droppedLine: "There will be no such matter · I remember you turned it down",
  none: "No such matter", noneLine: "This proposal is gone, or it belongs to another element.", failed: "Not done: {reason}", again: "Try again",
}

const ru: ChoiceUi = {
  title: "Как начать", loading: "Загружаю…", close: "Закрыть", back: "Назад", open: "💬 Открыть дело",
  work: "▶️ В работу", later: "🗓 Позже", talk: "💬 Обсудить", drop: "🗑 Удалить", workElement: "🧩 Разработать элемент",
  when: "Когда начать?",
  times: { m30: "через 30 минут", h1: "через час", h4: "через 4 часа", tomorrow: "завтра в это время", week: "через неделю", month: "через месяц" },
  started: "Запускаю", startedLine: "Исполнитель дела уже взялся · напишу, когда будет результат",
  queued: "В очереди", queuedLine: "Исполнитель доделает другое дело и сразу возьмётся за это",
  planned: "Поставил на {when}", plannedLine: "В это время исполнитель начнёт работу сам",
  decided: "Уже решено", decidedLine: "Ты выбрал «{choice}» — дело идёт так", chosenWords: { work: "В работу", later: "Позже", talk: "Обсудить", drop: "Удалить" },
  dropped: "Удалено", droppedLine: "Такого дела не будет · я запомнил, что ты отказался",
  none: "Нет такого дела", noneLine: "Такого предложения нет, или оно принадлежит другому элементу.", failed: "Не получилось: {reason}", again: "Ещё раз",
}

export const choiceUi = (lang: string): ChoiceUi => (lang === "ru" ? ru : en)
