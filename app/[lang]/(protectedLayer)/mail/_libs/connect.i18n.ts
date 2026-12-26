// The words of the connection of the mail in five steps (core step 1015; Roma, 2026-12-26, Telegram 4888, 4896, 4907: why, the two ways, the window with the agent, the key, the rules).
export type ConnectWords = {
  title: string; step: string; withAgent: string; alone: string; next: string
  why: { title: string; points: { sign: string; text: string }[]; address: string; hint: string; only: string; agree: string; more: string; bad: string }
  way: { title: string; text: string; agent: string; first: string; agentText: string; self: string; selfText: string; what: string; how: string }
  agent: {
    title: string; checkTitle: string; checkText: string; nameless: string; account: string; who: string; you: string
    does: { me: boolean; text: string }[]; start: string; again: string; self: string; signed: string; copied: string; settings: string
    now: Record<"opening" | "sign_in" | "create" | "not_offered" | "trouble" | "not_ready", { title: string; text: string }>
  }
  self: { title: string; steps: string[]; no: string; noText: string; open: string; next: string }
}

const en: ConnectWords = {
  title: "Connecting the mail", step: "Step {n} of 5", withAgent: "with the agent", alone: "by yourself", next: "Next",
  why: {
    title: "Why connect the mail", points: [{ sign: "🔴", text: "I tell you at once when a letter is urgent" }, { sign: "✍️", text: "I prepare an answer and send it only after your “yes”" }, { sign: "🔎", text: "I find the answer in your letters: “Who wrote about the contract?”" }, { sign: "☀️", text: "One digest in the morning instead of twenty letters" }],
    address: "Your Gmail address", hint: "name@gmail.com", only: "Only Gmail can be connected for now. Another mail will not fit.", agree: "I agree that Claude reads my letters", more: "What exactly it will see", bad: "This does not look like an address.",
  },
  way: {
    title: "How do we get the key to the mail?", text: "Google gives programs a spare key. Your main password stays with you.", agent: "With the agent, in the browser", first: "If it is your first time", agentText: "The agent opens the right page and tells you where to press. You need a laptop with Chrome.",
    self: "By yourself, by the instruction", selfText: "Faster if you have made such keys before. Can be done from the phone.", what: "What Google's app password is", how: "How to connect the browser",
  },
  agent: {
    title: "We make the key together", checkTitle: "Check which browser is open", checkText: "On the laptop it must be this very one:", nameless: "the Chrome you connected", account: "Claude account {account}", who: "Who does what", you: "You",
    does: [{ me: true, text: "opens the right page of Google" }, { me: false, text: "sign in, if Google asks" }, { me: true, text: "types the name and looks away" }, { me: false, text: "press “Create” and copy the key" }],
    start: "Begin", again: "Try again", self: "Do it myself", signed: "I have signed in", copied: "I have the key", settings: "Browser settings",
    now: {
      opening: { title: "Opening Google's page", text: "It takes about half a minute. Look at the laptop." }, sign_in: { title: "Google asks you to sign in", text: "Sign in on the laptop, then come back here." }, create: { title: "Your turn: press “Create”", text: "The name is typed, I have looked away. Copy the 16 letters Google shows: it shows them once." },
      not_offered: { title: "Google does not offer a key here", text: "2-Step Verification is off, or this is a work account where such keys are closed." }, trouble: { title: "The page did not open", text: "Nothing was changed in your account. You can try again or do it yourself." }, not_ready: { title: "The browser is not ready", text: "Turn it on in the settings, or make the key yourself." },
    },
  },
  self: { title: "Make the key", steps: ["Open Google's page and sign in", "Type a name, for example “Personal HQ”", "Press “Create” and copy the key", "Come back here"], no: "Google does not let you?", noText: "Turn on 2-Step Verification in your account: without it Google gives no keys. A work account may have none at all.", open: "Open Google's page", next: "I have the key" },
}
const ru: ConnectWords = {
  title: "Подключение почты", step: "Шаг {n} из 5", withAgent: "с агентом", alone: "сам", next: "Дальше",
  why: {
    title: "Зачем подключать почту", points: [{ sign: "🔴", text: "Скажу сразу, если письмо срочное" }, { sign: "✍️", text: "Подготовлю ответ и отправлю только после вашего «да»" }, { sign: "🔎", text: "Найду ответ в письмах: «Кто писал про договор?»" }, { sign: "☀️", text: "Утром пришлю одну сводку вместо двадцати писем" }],
    address: "Ваш адрес Gmail", hint: "имя@gmail.com", only: "Пока подключается только Gmail. Другая почта не подойдёт.", agree: "Разрешаю Claude читать мои письма", more: "Что именно он увидит", bad: "Это не похоже на адрес.",
  },
  way: {
    title: "Как получим ключ от почты?", text: "Google выдаёт для программ запасной ключ. Ваш главный пароль останется у вас.", agent: "С агентом, в браузере", first: "Если делаете впервые", agentText: "Агент откроет нужные страницы и подскажет, где нажать. Нужен ноутбук с Chrome.",
    self: "Сам, по инструкции", selfText: "Быстрее, если вы уже создавали такие ключи. Можно с телефона.", what: "Что такое пароль приложения Google", how: "Как подключить через браузер",
  },
  agent: {
    title: "Создаём ключ вместе", checkTitle: "Проверьте, какой браузер открыт", checkText: "На экране ноутбука должен быть именно этот:", nameless: "тот Chrome, который вы подключили", account: "аккаунт Claude {account}", who: "Кто что делает", you: "Вы",
    does: [{ me: true, text: "откроет нужную страницу Google" }, { me: false, text: "войдёте, если Google попросит" }, { me: true, text: "впишет название и отвернётся" }, { me: false, text: "нажмёте «Создать» и скопируете ключ" }],
    start: "Начать", again: "Попробовать ещё раз", self: "Сделаю сам", signed: "Вход выполнен", copied: "Ключ у меня", settings: "Настройки браузера",
    now: {
      opening: { title: "Открываю страницу Google", text: "Это около полуминуты. Посмотрите на ноутбук." }, sign_in: { title: "Google просит войти", text: "Войдите на ноутбуке и вернитесь сюда." }, create: { title: "Ваш ход: нажмите «Создать»", text: "Название вписано, я отвернулся. Скопируйте 16 букв: Google покажет их один раз." },
      not_offered: { title: "Google не даёт здесь ключ", text: "Выключена двухэтапная проверка, или это рабочая почта, где такие ключи закрыты." }, trouble: { title: "Страница не открылась", text: "В вашем аккаунте ничего не изменилось. Попробуйте ещё раз или сделайте сами." }, not_ready: { title: "Браузер не готов", text: "Включите его в настройках или создайте ключ сами." },
    },
  },
  self: { title: "Создайте ключ", steps: ["Откройте страницу Google и войдите", "Впишите название, например «Личный Штаб»", "Нажмите «Создать» и скопируйте ключ", "Вернитесь сюда"], no: "Google не даёт создать?", noText: "Включите в аккаунте двухэтапную проверку: без неё Google ключей не выдаёт. У рабочей почты их может не быть совсем.", open: "Открыть страницу Google", next: "Ключ у меня" },
}
export const connectWords = (lang: string): ConnectWords => (lang === "ru" ? ru : en)
