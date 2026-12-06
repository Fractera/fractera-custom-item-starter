// Words of the chat's timeline (node step 912-3). `en` is the base, `ru` the translation (two languages everywhere — check-i18n). The
// Russian words of the statuses, the fields and the head are the ones Roma approved in the mockup 4b (Telegram 3626 → 3630).
// 🔒 A SERVER RESOLVES THEM: a server file calls `threadTimelineUi(lang)` and hands the result to the island as a prop; a client file
// imports only the type.

/** A word by number: Russian needs four forms («1 ветка · 3 ветки · 5 веток»), English two (few and many repeat other). */
export type Plural = { one: string; few: string; many: string; other: string }

export type StepKinds = { said: string; found: string; decided: string; sent: string; reply: string; reminder: string; done: string; cancelled: string }

/** The words of the timeline — the server picks a language (`threadTimelineUi`) and hands them to the island. */
export type ThreadTimelineUi = {
  title: string
  newestFirst: string
  empty: string
  loading: string
  statuses: { planned: string; active: string; done: string }
  kinds: StepKinds
  fields: { task: string; got: string; result: string }
  /** a fold button, for a screen reader */
  open: string
  close: string
  /** `{when}` — since when a step is in progress */
  since: string
  /** in progress since yesterday — its own words («со вчера», never «с вчера») */
  sinceYesterday: string
  /** a planned step with a calendar time: the clock brings it to the person by itself */
  cronSoon: string
  /** a planned step the calendar holds no time for yet */
  noTime: string
  /** the big card of a fork deeper than one level (Roma 3656) */
  scheme: string
  /** `{n}` — how many branches leave the fork */
  branches: Plural
  /** `{n}` — how many steps lie below it */
  steps: Plural
  /** `{title}` — the branch the diagram draws, for a screen reader */
  schemeLabel: string
  yesterday: string
  /** 916 (Roma, Telegram 3994): the card on top of an open matter — its next contact from the calendar */
  next: { label: string; late: string; again: string; yesterday: string; today: string; tomorrow: string; noWords: string; place: string }
  /** 917: a step's place with no name — a point only */
  placeUnnamed: string
  /** 1.3.0 (the card Roma approved, Telegram 4004, 4056): the story label above a step — `start` for the matter's oldest step, else by kind */
  labels: StepKinds & { start: string }
}

const UI: Record<"en" | "ru", ThreadTimelineUi> = {
  en: {
    title: "Timeline",
    newestFirst: "newest on top",
    empty: "No steps yet.",
    loading: "Loading",
    statuses: { planned: "planned", active: "in progress", done: "done" },
    kinds: { said: "You said", found: "Found", decided: "Decided", sent: "Sent", reply: "Reply", reminder: "Reminder", done: "Done", cancelled: "Cancelled" },
    fields: { task: "Task", got: "Got", result: "Result" },
    open: "Open the details",
    close: "Fold the details",
    since: "since {when}",
    sinceYesterday: "since yesterday",
    cronSoon: "a reminder from Cron comes in Telegram",
    noTime: "no date yet",
    scheme: "Branch diagram",
    branches: { one: "{n} branch", few: "{n} branches", many: "{n} branches", other: "{n} branches" },
    steps: { one: "{n} step", few: "{n} steps", many: "{n} steps", other: "{n} steps" },
    schemeLabel: "The diagram of «{title}»",
    next: { label: "Next contact", late: "Overdue", again: "I will ask again {when}", yesterday: "yesterday", today: "today", tomorrow: "tomorrow", noWords: "I will ask how it is going", place: "by place" },
    placeUnnamed: "the place is marked",
    labels: { start: "How it started", said: "You said", found: "What we found", decided: "What we decided", sent: "Sent", reply: "Reply", reminder: "Reminder", done: "Done", cancelled: "Cancelled" },
    yesterday: "yesterday",
  },
  ru: {
    title: "Хронология",
    newestFirst: "новые сверху",
    empty: "Шагов пока нет.",
    loading: "Загружаю",
    statuses: { planned: "запланировано", active: "в процессе", done: "завершено" },
    kinds: { said: "Вы сказали", found: "Найдено", decided: "Решено", sent: "Отправлено", reply: "Ответ", reminder: "Напоминание", done: "Готово", cancelled: "Отменено" },
    fields: { task: "Задача", got: "Получено", result: "Итог" },
    open: "Открыть подробности",
    close: "Свернуть подробности",
    since: "с {when}",
    sinceYesterday: "со вчера",
    cronSoon: "напоминание из Cron придёт в Telegram",
    noTime: "пока без даты",
    scheme: "Схема ветки",
    branches: { one: "{n} ветка", few: "{n} ветки", many: "{n} веток", other: "{n} ветки" },
    steps: { one: "{n} шаг", few: "{n} шага", many: "{n} шагов", other: "{n} шага" },
    schemeLabel: "Схема ветки «{title}»",
    next: { label: "Следующий контакт", late: "Просрочено", again: "Спрошу снова: {when}", yesterday: "вчера", today: "сегодня", tomorrow: "завтра", noWords: "Спрошу, как продвигается", place: "по месту" },
    placeUnnamed: "место отмечено",
    labels: { start: "С чего началось", said: "Вы сказали", found: "Что нашли", decided: "Что решили", sent: "Отправлено", reply: "Ответ", reminder: "Напоминание", done: "Готово", cancelled: "Отменено" },
    yesterday: "вчера",
  },
}

export function threadTimelineUi(lang: string): ThreadTimelineUi {
  return UI[lang as "en" | "ru"] ?? UI.en
}
