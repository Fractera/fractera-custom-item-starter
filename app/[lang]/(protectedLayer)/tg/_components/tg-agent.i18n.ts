// Words of the agent card of the Mini App (node step 821). `en` base, `ru` translation; the screen picks one language and passes it to
// the island as a prop — the island imports only the type.
export type TgAgentUi = {
  agent: string; coding: string; waiting: string; sleeping: string; defaultModel: string; effort: string
  window: string; used: string; ofTokens: string; noWindow: string; noAnswer: string
  subscription: string; own: string; node: string; notSigned: string; bot: string; noBot: string
  /** 840-4 (the owner, Telegram 954): the fuel under the agent's card and its model choice */
  fuel: string; fiveHour: string; sevenDay: string; resets: string; notMeasured: string; change: string
  natives: string; more: string; less: string; off: string
  online: string; windowOf: string; usedOf: string; asks: string; asksCount: string; asksNone: string; badge: { coding: string; waiting: string; sleeping: string }
  modelPick: string; effortPick: string; effortFixed: string; switchTo: string; switching: string; willSwitch: string; asleepNoSwitch: string; switchFailed: string
  /** 898-6 (core step 898; Roma 3034): the account the agent runs on does not work — the crimson card instead of the fuel */
  inactive: string; none: string; inactiveWhy: string; noneWhy: string; signIn: string; nodeOnly: string
  /** 918-0 (Roma, Telegram 4098, 4100): another account of the person's own, signed in while the current one still works */
  accountPick: string; switchAccount: string; switchAccountWhy: string
}

const en: TgAgentUi = {
  agent: "The element's agent", coding: "Working on your task", waiting: "Waiting for you", sleeping: "Asleep — wakes on your message",
  defaultModel: "the default model", effort: "effort", window: "Context window", used: "{n} % used", ofTokens: "of {size} tokens",
  noWindow: "no conversation yet", noAnswer: "the core does not answer now — try again later",
  subscription: "Claude Code subscription", own: "its own account", node: "the node's subscription", notSigned: "not signed in yet",
  bot: "Telegram bot", noBot: "not connected yet",
  natives: "Native elements", more: "More · {n}", less: "Collapse", off: "off",
  online: "element online · updated {time}", windowOf: "Context window · {size} tokens", usedOf: "{used} of {size} used", asks: "Waiting for you", asksCount: "Waiting for confirmation · {n}",
  asksNone: "Nothing waits — all done ✓", badge: { coding: "working", waiting: "waiting", sleeping: "asleep" },
  fuel: "Subscription fuel", fiveHour: "5 hours", sevenDay: "7 days", resets: "resets {time}", notMeasured: "not measured yet", change: "Change",
  modelPick: "Model", effortPick: "Effort", effortFixed: "This model runs on effort medium.", switchTo: "Switch", switching: "Switching…",
  willSwitch: "I switch to {m} when the current turn ends", asleepNoSwitch: "The agent is asleep — write to it, and the model can be changed.",
  switchFailed: "It did not go through — try again.",
  inactive: "Subscription inactive", none: "No Claude subscription",
  inactiveWhy: "Claude does not accept this agent's sign-in: it expired, was revoked, or a payment did not go through. The agent cannot answer until it signs in again.",
  noneWhy: "The agent is not signed in to a Claude account and cannot work.", signIn: "Sign in to Claude",
  nodeOnly: "The agent runs on the node's subscription — the node's architect signs it in from the main bot's Panel.",
  accountPick: "Claude account", switchAccount: "Change the Claude account",
  switchAccountWhy: "Sign in with another account of your own. The current one keeps working until the new one is in.",
}

const ru: TgAgentUi = {
  agent: "Агент элемента", coding: "Работает над задачей", waiting: "Ждёт вас", sleeping: "Спит — проснётся от вашего сообщения",
  defaultModel: "модель по умолчанию", effort: "усилие", window: "Окно контекста", used: "занято {n} %", ofTokens: "из {size} токенов",
  noWindow: "разговора ещё не было", noAnswer: "ядро сейчас не отвечает — попробуйте позже",
  subscription: "Подписка Claude Code", own: "свой аккаунт", node: "подписка узла", notSigned: "вход ещё не выполнен",
  bot: "Telegram-бот", noBot: "ещё не подключён",
  natives: "Нативные элементы", more: "Ещё · {n}", less: "Свернуть", off: "выключен",
  online: "элемент в сети · обновлено {time}", windowOf: "Контекстное окно · {size} токенов", usedOf: "занято {used} из {size}", asks: "Ждёт вас", asksCount: "Ждёт подтверждения · {n}",
  asksNone: "Ничего не ждёт — всё сделано ✓", badge: { coding: "работает", waiting: "ждёт", sleeping: "спит" },
  fuel: "Топливо подписки", fiveHour: "5 часов", sevenDay: "7 дней", resets: "сброс {time}", notMeasured: "ещё не замерен", change: "Сменить",
  modelPick: "Модель", effortPick: "Усилие", effortFixed: "У этой модели усилие medium.", switchTo: "Переключить", switching: "Переключаю…",
  willSwitch: "Переключусь на {m}, когда закончу текущий ход", asleepNoSwitch: "Агент спит — напишите ему, и модель можно будет сменить.",
  switchFailed: "Не вышло — попробуйте ещё раз.",
  inactive: "Подписка неактивна", none: "Нет подписки Claude",
  inactiveWhy: "Claude не принимает вход этого агента: срок входа истёк, вход отозван или не прошла оплата. Агент не ответит, пока не войдёт заново.",
  noneWhy: "Агент не вошёл в аккаунт Claude и не может работать.", signIn: "Войти в Claude",
  nodeOnly: "Агент работает на подписке узла — войти в неё может архитектор узла из Пульта главного бота.",
  accountPick: "Аккаунт Claude", switchAccount: "Сменить аккаунт Claude",
  switchAccountWhy: "Войдите другим своим аккаунтом. Текущий работает, пока новый не вошёл.",
}

const ALL: Record<string, TgAgentUi> = { en, ru }
export const tgAgentUi = (lang: string): TgAgentUi => ALL[lang] ?? en
