// Words of the one screen a stopped Claude account shows in this element's Mini App (core step 944-4). `en` base, `ru` translation; the
// screen picks one language and passes it to the island as a prop — the island imports only the type. The plans as claude.com/pricing
// says them, read 2026-12-10: Max $100 — 5× Pro every 5 hours and every week; Ultra $200 — 10× Pro weekly, no 5-hour limit.
export type TgClaudeStopUi = {
  out: string; five: string; week: string; subNode: string; subOwn: string; nodeWho: string
  inactive: string; none: string; inactiveWhy: string; noneWhy: string
  nodeNote: string; invited: string; toMain: string; switchAccount: string; signIn: string
  planIs: string; upPro: string; upMax: string; plans: string; pay: string; warn: string; days: string
  planNames: Record<string, string>
}

const planNames = { free: "Free", pro: "Pro", max: "Max", ultra: "Ultra", team: "Team", enterprise: "Enterprise" }

const en: TgClaudeStopUi = {
  out: "Limit reached", five: "The 5-hour limit of {sub}", week: "The weekly limit of {sub}", subNode: "the node's subscription", subOwn: "your Claude subscription",
  nodeWho: "The node's subscription",
  inactive: "Subscription inactive", none: "No Claude subscription",
  inactiveWhy: "Claude does not accept this account's sign-in: it expired, was revoked, or a payment did not go through.",
  noneWhy: "The agent is not signed in to any Claude account and cannot work.",
  nodeNote: "You work on the node's subscription together with the main agent. Renew it there — every element comes back together.",
  invited: "The architect already knows. Once the subscription is back, the agent answers again — write to it then.",
  toMain: "Open the main agent", switchAccount: "Change the Claude account", signIn: "Sign in to Claude",
  planIs: "Your plan is {plan}.", upPro: "Max ($100 a month) gives 5 times more work, every 5 hours and every week. Ultra ($200) gives 10 times more a week and no 5-hour limit.",
  upMax: "Ultra ($200 a month) gives twice the weekly work of Max and no 5-hour limit.", plans: "Claude plans ›", pay: "Check the payment ›",
  warn: "Only your own accounts. Switching accounts often may get them blocked.", days: "d", planNames,
}

const ru: TgClaudeStopUi = {
  out: "Лимит исчерпан", five: "Лимит 5 часов {sub}", week: "Недельный лимит {sub}", subNode: "подписки узла", subOwn: "вашей подписки Claude",
  nodeWho: "Подписка узла",
  inactive: "Подписка неактивна", none: "Нет подписки Claude",
  inactiveWhy: "Claude не принимает вход этого аккаунта: срок входа истёк, вход отозван или не прошла оплата.",
  noneWhy: "Агент не вошёл ни в один аккаунт Claude и не может работать.",
  nodeNote: "Вы работаете на подписке узла вместе с главным агентом. Обновите её там — все элементы оживут вместе.",
  invited: "Архитектор уже знает. Как только подписка оживёт, агент снова ответит — напишите ему тогда.",
  toMain: "Открыть главного агента", switchAccount: "Сменить аккаунт Claude", signIn: "Войти в Claude",
  planIs: "Ваш тариф {plan}.", upPro: "На Max ($100 в месяц) работы в 5 раз больше: и каждые 5 часов, и за неделю. На Ultra ($200) — в 10 раз больше за неделю и без 5-часового лимита.",
  upMax: "На Ultra ($200 в месяц) работы за неделю вдвое больше, чем на Max, и без 5-часового лимита.", plans: "Тарифы Claude ›", pay: "Проверить оплату ›",
  warn: "Только свои аккаунты. Частые переключения между аккаунтами могут привести к блокировке.", days: "д", planNames,
}

const ALL: Record<string, TgClaudeStopUi> = { en, ru }
export const tgClaudeStopUi = (lang: string): TgClaudeStopUi => ALL[lang] ?? en
