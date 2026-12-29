// СЛОВА РАЗДЕЛА «ПОДПИСКА CLAUDE CODE» — рядом с островком (267-2).
//
// 🔒 В ПАМЯТИ ЭТИ СЛОВА БЫЛИ ВПИСАНЫ В КОД ПО-РУССКИ («Вход по подписке Claude Code», «Сбросить»). Здесь они
// вынесены в словарь: закон узла — каждая видимая строка в `_data` или словаре островка, иначе её не видит
// сторож словарей и она не переводится.

export type ClaudeSubscriptionWords = {
  checking: string
  onTitle: string
  onText: string
  offTitle: string
  offText: string
  /** 833-3: a walled element on a dedicated server with no account of its own */
  walledTitle: string
  walledText: string
  unknownTitle: string
  unknownText: string
  login: string
  relogin: string
  starting: string
  recheck: string
  terminalNote: string
  close: string
  quota: string
  forbidden: string
  /** 372-2: выход из отказа на временном адресе. */
  exitWhy: string
  exitOpen: string
  modalTitle: string
  modalText: string
  copyLink: string
  copied: string
  openLink: string
  codePlaceholder: string
  sendCode: string
  codeSent: string
  /** 689: своя подписка элемента — переключатель «чья подписка» и правило. */
  ownTitle: string
  ownNode: string
  ownOwn: string
  ownOnText: string
  ownQuota: string
  ownBusy: string
  ownFailed: string
}

const DICT: Record<string, ClaudeSubscriptionWords> = {
  en: {
    checking: "Asking Claude Code on the node's machine…",
    onTitle: "Connected",
    onText: "Account {email} · plan {plan}. Every agent of this node works under it.",
    offTitle: "Not connected",
    offText: "Agents of this node cannot start until you sign in to your Claude subscription.",
    walledTitle: "This element's agent is not signed in to Claude",
    walledText: "This element's agent works only on its own Claude account, never on the node's. Choose «own subscription» above and sign in — the same account will do.",
    unknownTitle: "Claude Code did not answer",
    unknownText: "The command-line tool may not be installed on the node's machine, or it did not respond in time.",
    login: "Sign in with Claude subscription",
    relogin: "Sign in again",
    starting: "Starting sign-in…",
    recheck: "Check again",
    terminalNote: "This is the real sign-in of Claude Code. When a link appears, a window opens with it; paste the code Anthropic gives you.",
    close: "Close",
    quota: "One subscription serves everything here: the node terminal, the Telegram bot and your own work at the computer. They share the same usage limit.",
    forbidden: "Only the architect can manage the subscription, and only from the node's machine or your own domain.",
    exitWhy: "This is closed on the temporary internet address so that nobody with the link can run commands on the node's machine. Open this page on that machine, or connect your own domain.",
    exitOpen: "Open on the node's machine",
    modalTitle: "Claude Code — sign in with your subscription",
    modalText: "Open the link, sign in to your Anthropic account, then paste the code it gives you below.",
    copyLink: "Copy link",
    copied: "Copied",
    openLink: "Open",
    codePlaceholder: "Paste the code here",
    sendCode: "Send the code",
    codeSent: "Sent",
    ownTitle: "Whose subscription this element uses",
    ownNode: "The node's subscription",
    ownOwn: "This element's own subscription",
    ownOnText: "Account {email} · plan {plan}. Only this element works under it.",
    ownQuota: "This element has its own subscription: its usage limit is its own and does not touch the node's.",
    ownBusy: "Turn this element's agent off first: its session runs under the subscription it started with.",
    ownFailed: "The switch did not go through. Check again in a moment.",
  },
  ru: {
    checking: "Спрашиваю Claude Code на компьютере, где стоит узел…",
    onTitle: "Подключена",
    onText: "Учётная запись {email} · тариф {plan}. Под ней работают все агенты этого узла.",
    offTitle: "Не подключена",
    offText: "Агенты этого узла не запустятся, пока вы не войдёте в свою подписку Claude.",
    walledTitle: "Агент этого элемента не вошёл в Claude",
    walledText: "Агент этого элемента работает только на своём аккаунте Claude, никогда на аккаунте узла. Выберите выше «Собственную подписку этого элемента» и войдите — можно тем же аккаунтом.",
    unknownTitle: "Claude Code не ответил",
    unknownText: "Возможно, программа не установлена на компьютере, где стоит узел, или не успела ответить.",
    login: "Войти по подписке Claude",
    relogin: "Войти заново",
    starting: "Запускаю вход…",
    recheck: "Проверить снова",
    terminalNote: "Это настоящий вход Claude Code. Когда появится ссылка, откроется окно с ней; вставьте код, который выдаст Anthropic.",
    close: "Закрыть",
    quota: "Одна подписка обслуживает всё: терминал узла, Telegram-бот и вашу собственную работу за компьютером. Лимит у них общий.",
    forbidden: "Управлять подпиской может только архитектор и только с компьютера, где стоит узел, или со своего домена.",
    exitWhy: "На временном адресе в интернете это закрыто, чтобы никто по ссылке не мог выполнять команды на компьютере, где стоит узел. Откройте эту страницу на нём самом или подключите свой домен.",
    exitOpen: "Открыть на компьютере, где стоит узел",
    modalTitle: "Claude Code — вход по вашей подписке",
    modalText: "Откройте ссылку, войдите в свою учётную запись Anthropic и вставьте выданный код в поле ниже.",
    copyLink: "Скопировать ссылку",
    copied: "Скопировано",
    openLink: "Открыть",
    codePlaceholder: "Вставьте код сюда",
    sendCode: "Отправить код",
    codeSent: "Отправлено",
    ownTitle: "Чья подписка у этого элемента",
    ownNode: "Подписка узла",
    ownOwn: "Собственная подписка этого элемента",
    ownOnText: "Учётная запись {email} · тариф {plan}. Под ней работает только этот элемент.",
    ownQuota: "У этого элемента собственная подписка: лимит у него свой и лимит узла не трогает.",
    ownBusy: "Сначала выключите агента этого элемента: его сессия идёт по подписке, с которой запущена.",
    ownFailed: "Переключить не удалось. Проверьте ещё раз через минуту.",
  },
}

/** Слова на выбранном языке; незнакомый язык честно деградирует до английского. */
export function claudeSubscriptionWords(lang: string): ClaudeSubscriptionWords {
  return DICT[lang] ?? DICT.en
}
