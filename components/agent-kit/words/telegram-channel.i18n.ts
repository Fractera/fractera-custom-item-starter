// СЛОВА РАЗДЕЛА «TELEGRAM-БОТ» — рядом с островком (267-3).
//
// 🔒 ПЕРЕНОС СМЫСЛА МАСТЕРСКОЙ ПАМЯТИ (BotFather → токен → допуск ссылкой → запуск → работа). Там слова
// жили в общем словаре мастерской; здесь — рядом с островком, двумя языками, по закону узла.

export type TelegramChannelWords = {
  loading: string
  forbidden: string
  /** 372-2: выход из отказа на временном адресе. */
  exitWhy: string
  exitOpen: string
  intro: string

  step1Title: string
  /** `{cmd}` — место команды /newbot: её рисует островок с фоном, как команду (267-3, правка владельца) */
  step1Text: string
  step1Points: string[]
  openBotFather: string
  nameLabel: string
  usernameLabel: string
  copy: string
  copied: string

  step2Title: string
  step2Text: string
  tokenLabel: string
  tokenHint: string
  saveToken: string
  saving: string
  /** «Бот @{username} сохранён · токен …{tail}» */
  tokenSaved: string

  // Ступень 3 — активация одним нажатием, слова памяти (`build.i18n.ts`: stepActivateLead, activateBtn…).
  step3Title: string
  step3Text: string
  activateBtn: string
  activateHint: string
  activateWaiting: string
  activated: string
  /**
   * Системное сообщение о состоянии. 🛑 ЕГО ШЛЁТ УЗЕЛ НАПРЯМУЮ ЧЕРЕЗ BOT API, А НЕ CLAUDE CODE: на START и на
   * любое сообщение, пока терминал выключен, — раньше, чем человек поймёт, что ничего не работает (решение
   * владельца 2026-09-22). `{subscription}` и `{terminal}` — адреса разделов, подставляет островок.
   */
  msgActive: string
  msgInactive: string
  msgNoSubscription: string

  // Ступень 4 — только состояние; запуск и остановка — во вкладке «Терминал» (решение владельца 2026-09-22).
  step4Title: string
  step4Text: string
  /** 552-6: ступень 4 ещё одного бота элемента (H2H, заказы, работа) — без терминала. */
  slotStep4Text: string
  cardActive: string
  cardInactive: string
  /** терминал запущен до того, как бот был подключён: `claude` в нём без канала */
  cardWithoutChannel: string
  openTerminal: string
  openChat: string
  /** «Допущено: {n}» */
  allowedCount: string
  notes: string[]

  locked: string
  errors: Record<string, string>
  retry: string
  /** Danger zone (the owner, 2026-11-19): the bot taken off the node, the ladder from step 1 again */
  remove: { zone: string; title: string; text: string; button: string; dialogTitle: string; risks: string[]; agree: string; confirm: string; cancel: string; done: string }
}

const DICT: Record<string, TelegramChannelWords> = {
  en: {
    loading: "Asking the node…",
    forbidden: "Only the architect can set up the bot, and only from the node's machine or your own domain.",
    exitWhy: "This is closed on the temporary internet address so that nobody with the link can run commands on the node's machine. Open this page on that machine, or connect your own domain.",
    exitOpen: "Open on the node's machine",
    intro:
      "You write to your own bot in Telegram, and Claude Code answers from the folder of this service on the node's machine. The bot, its token and its list of allowed people are yours — nothing passes through Fractera.",

    step1Title: "Create a bot at @BotFather",
    step1Text: "BotFather is Telegram's own bot for making bots. Open it, send {cmd} and answer its two questions.",
    step1Points: [
      "First it asks for a name — what people see in the chat header.",
      "Then a username — the address of the bot; it must end with «bot».",
      "At the end BotFather sends a token: a long line with a colon. Copy it — or its whole message — for the next step.",
    ],
    openBotFather: "Open @BotFather",
    nameLabel: "A name you can use",
    usernameLabel: "A username you can use",
    copy: "Copy",
    copied: "Copied",

    step2Title: "Bring the token",
    step2Text: "The node checks it with Telegram itself and keeps it on its own machine. It is never shown again — only its last four characters.",
    tokenLabel: "The bot's token, or BotFather's whole message",
    tokenHint: "looks like 123456789:AA… — or paste BotFather's whole message: the node finds the token itself",
    saveToken: "Save token",
    saving: "Checking with Telegram…",
    tokenSaved: "Bot @{username} saved · token …{tail}",

    step3Title: "Activate the connection",
    step3Text:
      "One press. The button opens your bot in Telegram; press START (or «Send») there — and the connection is active. You do not need to type anything or copy any codes.",
    activateBtn: "Activate the connection in Telegram",
    activateHint: "Telegram will open the chat with your bot. Press the big button at the bottom of that chat.",
    activateWaiting: "Waiting for the press… as soon as it happens, your node sends you a message there with the state of your terminal.",
    activated: "Connected. Your node sent you a message in Telegram with the state of your terminal.",
    msgActive:
      "This message was sent by your node. The agent is on — write and it will answer. The whole conversation is visible in the terminal: {terminal}",
    msgInactive:
      "This message was sent by your node. The agent is off right now. Just start the conversation — send a message and I will offer to turn it on. Or turn the agent on here: {terminal}",
    msgNoSubscription:
      "This message was sent by your node. Claude Code on the node's machine is not signed in to a subscription. First sign in: {subscription} — then start the terminal: {terminal}",

    step4Title: "Write to the bot",
    step4Text: "The bot works inside the Claude Code session of the terminal. You start and stop it in the «Terminal» tab.",
    slotStep4Text: "The bot is connected to this element. How it will work is still being built: for now it answers every message with one line, and the node's main agent can write to you through it.",
    cardActive:
      "Everything you type in the Telegram chat is shown in your terminal — you can continue the conversation there at any moment.",
    cardInactive: "Your terminal is not active — Telegram cannot work. Press the button to open the terminal.",
    cardWithoutChannel:
      "The terminal was started before the bot was connected — Telegram cannot work. Open the terminal, stop the agent and start it again.",
    openTerminal: "Open the terminal",
    openChat: "Open the chat",
    allowedCount: "Allowed: {n}",
    remove: {
      zone: "Danger zone",
      title: "Remove the bot from this node",
      text: "If the bot stopped answering or you want to connect another one: its token, its admitted people and its messages leave the node, and the steps above start again from step 1.",
      button: "Remove the bot…",
      dialogTitle: "Remove @{bot} from the node?",
      risks: [
        "The bot's token, the list of admitted people and its kept messages are erased from the node's machine for good.",
        "The bot itself stays in Telegram — delete it in @BotFather if it is no longer needed, or connect it again with a new token.",
        "Until a bot is connected again, this agent does not answer in Telegram; the terminal works as before.",
      ],
      agree: "I understand: @{bot} leaves this node",
      confirm: "Remove the bot",
      cancel: "Not now",
      done: "The bot is removed. Start again from step 1.",
    },
    notes: [
      "The bot answers while the node's machine is on and the agent is running in the terminal.",
      "It spends your Claude subscription — the same limit as the terminal and your own work.",
      "Channels are a research preview by Anthropic: their flags may change.",
    ],

    locked: "Complete the step above first.",
    errors: {
      "empty-token": "Paste the token first.",
      "bad-format": "No bot token here: paste the token (digits, a colon, a long line of letters) or BotFather's whole message.",
      "token-rejected": "Telegram does not recognise this token. Copy it from BotFather again.",
      "token-used-by-another-bot": "This token already belongs to another bot of this element. Create a separate bot at BotFather.",
      "unknown-slot": "This page has no such bot.",
      "telegram-unreachable": "Telegram did not answer. Check the internet on the node's machine.",
      "telegram-refused": "Telegram refused the request.",
      "no-bot-username": "Save the token first.",
      "no-activation": "The link has expired. Get a new one.",
      "no-token": "Save the token first.",
      network: "The node did not answer.",
      "server-silent": "The server's node did not answer. It may still be starting: try again in a minute.",
      "server-unreachable": "The server cannot be reached over SSH. Check that it is on.",
    },
    retry: "Try again",
  },
  ru: {
    loading: "Спрашиваю узел…",
    forbidden: "Настраивать бота может только архитектор и только с компьютера, где стоит узел, или со своего домена.",
    exitWhy: "На временном адресе в интернете это закрыто, чтобы никто по ссылке не мог выполнять команды на компьютере, где стоит узел. Откройте эту страницу на нём самом или подключите свой домен.",
    exitOpen: "Открыть на компьютере, где стоит узел",
    intro:
      "Вы пишете своему боту в Telegram, а отвечает Claude Code из папки этой службы на компьютере, где стоит узел. Бот, его токен и список допущенных — ваши; через Fractera не проходит ничего.",

    step1Title: "Создайте бота у @BotFather",
    step1Text: "BotFather — собственный бот Telegram для создания ботов. Откройте его, отправьте {cmd} и ответьте на два вопроса.",
    step1Points: [
      "Сначала он спросит имя — его видят в заголовке чата.",
      "Затем имя пользователя — адрес бота; оно обязано оканчиваться на «bot».",
      "В конце BotFather пришлёт токен — длинную строку с двоеточием. Скопируйте её или всё сообщение целиком для следующей ступени.",
    ],
    openBotFather: "Открыть @BotFather",
    nameLabel: "Имя, которое можно взять",
    usernameLabel: "Имя пользователя, которое можно взять",
    copy: "Скопировать",
    copied: "Скопировано",

    step2Title: "Принесите токен",
    step2Text: "Узел проверит его у самого Telegram и сохранит у себя. Больше он не показывается — только четыре последних знака.",
    tokenLabel: "Токен бота или всё сообщение BotFather",
    tokenHint: "вида 123456789:AA… — или вставьте сообщение BotFather целиком: узел сам найдёт в нём токен",
    saveToken: "Сохранить токен",
    saving: "Проверяю у Telegram…",
    tokenSaved: "Бот @{username} сохранён · токен …{tail}",

    step3Title: "Активируйте соединение",
    step3Text:
      "Одно нажатие. Кнопка откроет вашего бота в Telegram — нажмите там START (или «Отправить»), и соединение активно. Ничего печатать и никакие коды копировать не нужно.",
    activateBtn: "Активировать соединение в Telegram",
    activateHint: "Telegram откроет чат с вашим ботом. Нажмите большую кнопку внизу этого чата.",
    activateWaiting: "Жду нажатия… как только оно случится, узел пришлёт вам туда сообщение о состоянии терминала.",
    activated: "Соединение активно. Узел прислал вам в Telegram сообщение о состоянии терминала.",
    msgActive:
      "Это сообщение отправил ваш узел. Агент включён — пишите, он ответит. Вся переписка видна в терминале: {terminal}",
    msgInactive:
      "Это сообщение отправил ваш узел. Агент сейчас выключен. Просто начните диалог — напишите сообщение, и я предложу его включить. Или включите агента по ссылке: {terminal}",
    msgNoSubscription:
      "Это сообщение отправил ваш узел. Claude Code на компьютере, где стоит узел, не вошёл в подписку. Сначала войдите в подписку: {subscription} — затем запустите терминал: {terminal}",

    step4Title: "Пишите боту",
    step4Text: "Бот работает внутри сессии Claude Code терминала. Запускаете и останавливаете её вы во вкладке «Терминал».",
    slotStep4Text: "Бот подключён к этому элементу. Как он будет работать, ещё строится: пока он отвечает на каждое сообщение одной строкой, а главный агент узла может писать вам через него.",
    cardActive:
      "Всё, что вы печатаете в чате Telegram, отображается в вашем терминале — в нём вы можете продолжить общение в любой момент.",
    cardInactive: "Ваш терминал неактивен — Telegram не сможет работать. Нажмите кнопку, чтобы открыть терминал.",
    cardWithoutChannel:
      "Терминал запущен до подключения бота — Telegram не сможет работать. Откройте терминал, остановите агента и запустите снова.",
    openTerminal: "Открыть терминал",
    openChat: "Открыть чат",
    allowedCount: "Допущено: {n}",
    remove: {
      zone: "Опасная зона",
      title: "Удалить бота с этого узла",
      text: "Если бот перестал отвечать или вы хотите подключить другого: его токен, допущенные люди и сообщения уйдут с узла, и шаги выше начнутся заново с первого.",
      button: "Удалить бота…",
      dialogTitle: "Удалить @{bot} с узла?",
      risks: [
        "Токен бота, список допущенных и его сохранённые сообщения навсегда стираются с компьютера, где стоит узел.",
        "Сам бот остаётся в Telegram — удалите его в @BotFather, если он больше не нужен, или подключите снова с новым токеном.",
        "Пока бот не подключён снова, этот агент в Telegram не отвечает; терминал работает как прежде.",
      ],
      agree: "Я понимаю: @{bot} уйдёт с этого узла",
      confirm: "Удалить бота",
      cancel: "Не сейчас",
      done: "Бот удалён. Начните заново с шага 1.",
    },
    notes: [
      "Бот отвечает, пока включён компьютер, где стоит узел, и в терминале запущен агент.",
      "Он тратит вашу подписку Claude — тот же лимит, что у терминала и вашей работы.",
      "Каналы — исследовательская версия Anthropic: их флаги могут измениться.",
    ],

    locked: "Сначала пройдите ступень выше.",
    errors: {
      "empty-token": "Сначала вставьте токен.",
      "bad-format": "Токена здесь нет: вставьте токен (цифры, двоеточие, длинная строка букв) или сообщение BotFather целиком.",
      "token-rejected": "Telegram не узнаёт этот токен. Скопируйте его у BotFather заново.",
      "token-used-by-another-bot": "Этот токен уже у другого бота этого элемента. Создайте у BotFather отдельного бота.",
      "unknown-slot": "У этой страницы нет такого бота.",
      "telegram-unreachable": "Telegram не ответил. Проверьте интернет на компьютере, где стоит узел.",
      "telegram-refused": "Telegram отклонил запрос.",
      "no-bot-username": "Сначала сохраните токен.",
      "no-activation": "Ссылка истекла. Получите новую.",
      "no-token": "Сначала сохраните токен.",
      network: "Узел не ответил.",
      "server-silent": "Узел на сервере не ответил. Возможно, он ещё запускается: попробуйте через минуту.",
      "server-unreachable": "Сервер недоступен по SSH. Проверьте, что он включён.",
    },
    retry: "Повторить",
  },
}

/** Слова на выбранном языке; незнакомый язык честно деградирует до английского. */
export function telegramChannelWords(lang: string): TelegramChannelWords {
  return DICT[lang] ?? DICT.en
}
