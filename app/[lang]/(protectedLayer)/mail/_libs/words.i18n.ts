// The words of the branch «mail» — the screens 5–9, 22, 45–48 of «Почта вашего узла» (Roma, Telegram 4776). Two languages, as the Mini App's.
import type { Plural } from "@/lib/words"

type Said = { title: string; text: string }
export type MailWords = {
  back: string; title: string; today: string; menu: string; home: string; again: string
  silent: string; absent: Said
  day: { pick: string; back: string; legend: string; next: string; prev: string }
  sides: { label: string; chat: string; letters: string }
  letters: {
    waits: string; done: string; rest: string; quiet: string; topics: string; topicsLine: string; count: Plural; more: string
    answered: string; marked: string; empty: Said; emptyPast: Said; reading: string; sorted: string; stopped: string
  }
  first: { title: string; reading: string; line: string; going: string; mailings: string; notices: string; rest: string; important: string; show: string; when: string; chose: string; enter: string }
  digest: { title: string; text: string; off: string; soon: string }
  allow: { title: string; line: string; does: Said; sees: Said; never: Said; agree: string; note: string; go: string }
  connect: { title: string; line: string; twoStep: string; create: string; createHint: string; open: string; address: string; addressHint: string; host: string; hostHint: string; note: string; enter: string; opening: string; checking: string; badAddress: string; inBot: string; failed: string; given: string }
  box: { title: string; works: string; looked: string; notYet: string; urgent: Said; digest: Said; spam: Said; closed: string; rules: string; mode: string; modeNow: string; off: string; on: string; soon: string; labels: Said; saved: string; failed: string }
  offSheet: { title: string; text: string; go: string; stay: string; done: string; open: string }
  closed: { title: string; line: string; by: string; add: string; note: string; empty: string; value: string; valueHint: string; name: string; nameHint: string; save: string; cancel: string; bad: string; folder: string }
  topics: { title: string; back: string; all: string; waitMe: string; waitThem: string; head: string; note: string; labels: string; add: string; addHint: string; save: string; cancel: string; none: string }
  mode: { title: string; line: string; usual: string; on: string; turbo: string; key: string; usualLines: string[]; turboLines: string[]; note: string; keep: string; soon: string }
  why: { title: string; line: string; works: Said; enter: string; turnOn: string }
  letter: { back: string; from: string; when: string; todayAt: string; files: string; cut: string; mine: string; closed: string; gone: string; what: string; reply: Said; plan: Said; matter: Said; quiet: Said; quietDone: string; soon: string; earlier: string; spam: string
    /** the strip of «Напомнить вечером»: it is being set · it stands · it was taken back · it did not work; the words of its key in each */
    remind: { busy: string; on: string; stop: string; off: Said; again: string; failed: Said; retry: string } }
  talk: { placeholder: string; thinking: string; empty: Said; emptyPast: Said; toToday: string; notSent: string; busy: string; noFiles: string; earlier: string; day: string; waits: string; nobody: string; none: string; answer: string; writing: string; over: string }
}

const en: MailWords = {
  back: "Back", title: "Mail", today: "Today", menu: "Menu of the mail", home: "Home", again: "Try again",
  silent: "“Mail” does not answer now. Your letters are in the box, nothing is lost.",
  absent: { title: "There is no “Mail” on this node", text: "Ask the main agent of the node to add it, then come back here." },
  day: { pick: "Another day", back: "Today", legend: "", next: "Next month", prev: "Previous month" },
  sides: { label: "The sides of the mail", chat: "Chat", letters: "Letters" },
  letters: {
    waits: "Waiting for you", done: "Dealt with", rest: "No answer needed", quiet: "Mailings and notices", topics: "All letters by topic", topicsLine: "Since {day}, {n}",
    count: { one: "{n} letter", other: "{n} letters" }, more: "and {n} more", answered: "You answered {at}", marked: "You marked this {at}",
    empty: { title: "No letters yet today", text: "I look every ten minutes while the computer is on." }, emptyPast: { title: "No letters that day", text: "Pick another day in the calendar." },
    reading: "Reading your letters: {done} of {total}", sorted: "Everything that waited is dealt with", stopped: "The mail is not read now",
  },
  first: { title: "The mail is connected", reading: "Reading your letters", line: "Sorted the letters since {day}: {n}.", going: "Since {day}: {done} of {total}.", mailings: "Mailings and advertising", notices: "Notices", rest: "The others", important: "Important", show: "Show the important ones", when: "When to send the digest", chose: "You chose: {what}", enter: "Enter the 16 letters" },
  digest: { title: "The morning digest", text: "One message a day: who waits for you and what is due.", off: "Do not send it", soon: "I keep the hour now, the digest itself starts with the next part of the mail." },
  allow: {
    title: "Connect the mail", line: "The mail of your node", does: { title: "What I will do", text: "Read all your mail and the spam, look for what matters" }, sees: { title: "Who sees the letters", text: "Mailings are dropped by code. Claude reads the others on your subscription" },
    never: { title: "What I never do without you", text: "I do not send or delete a letter, I do not open a link or a file" }, agree: "I understand that Claude reads the letters", note: "You can turn it off at any moment. The letters of a bank or a doctor can be closed to me beforehand.", go: "Connect Gmail",
  },
  connect: {
    title: "Connection", line: "Gmail", twoStep: "Google's 2-Step Verification is on", create: "Create an app password", createHint: "Google shows the 16 letters once", open: "Open Google's page", address: "Your Gmail", addressHint: "name@gmail.com",
    host: "The mail server (IMAP)", hostHint: "This address does not say where its mail lives. The server is named in the help of your mail.", note: "A secure window of the node opens for the letters. Your usual Google password does not fit there. You can revoke these 16 letters in your Google account.",
    enter: "Enter the 16 letters", opening: "Opening the window", checking: "Checking the sign-in", badAddress: "This does not look like an address.", inBot: "Open this page from the bot in Telegram: the window opens only from there.", failed: "The window did not open. Try again.", given: "The letters are given, I check the sign-in",
  },
  box: {
    title: "Mail settings", works: "It works", looked: "{address}, looked at {at}", notYet: "{address}, has not looked yet", urgent: { title: "Urgent at once", text: "Deadlines, money, cancellations. Silent at night" }, digest: { title: "Morning digest", text: "Every day at {at}" },
    spam: { title: "Take answers out of spam", text: "Move the proven ones into the inbox" }, labels: { title: "Labels in Gmail", text: "The same topics stand in your Gmail" }, closed: "Whose letters not to read", rules: "What counts as important", mode: "How to sort", modeNow: "usual", off: "Turn the mail off", on: "Turn the mail on", soon: "soon", saved: "Saved", failed: "It did not go through. Try again.",
  },
  offSheet: { title: "Turn the mail off?", text: "The password is erased from the node. Your labels and letters stay where they are.", go: "Turn off", stay: "Keep it", done: "The mail is off", open: "Open Google's page" },
  closed: { title: "Do not read", line: "Mail settings", by: "closed by you {day}", add: "Add an address or a folder", note: "Code drops these letters before Claude: it sees neither the text nor the subject. The digest only says “There is a letter from the bank”.", empty: "Nobody is closed yet.", value: "Address, domain or folder", valueHint: "@bank.com", name: "What to call it", nameHint: "My bank", save: "Do not read", cancel: "Cancel", bad: "This does not fit: an address, a domain with @ or the name of a Gmail folder.", folder: "folder" },
  topics: { title: "By topic", back: "Letters", all: "All", waitMe: "Wait for me", waitThem: "I wait", head: "Topics", note: "Since {day}, {n} sorted.", labels: "The same labels stand in your Gmail.", add: "A topic of your own", addHint: "For example, Tennis", save: "Add", cancel: "Cancel", none: "Nothing here yet." },
  mode: { title: "How to sort", line: "Mail settings", usual: "Usual", on: "on", turbo: "Turbo", key: "needs a key", usualLines: ["Claude reads and sorts the letters", "On your subscription, no key", "One company sees the letters, Anthropic"], turboLines: ["Jev puts the labels, Claude reads only what matters", "About 6 cents for 1000 letters", "Jev gets the sender's domain, the subject and the start of a letter, without addresses and files"], note: "Letters from the senders you closed go nowhere in both modes. You can switch any day.", keep: "Keep the usual one", soon: "soon" },
  why: { title: "Not now", line: "Mail", works: { title: "It works", text: "There is no reason to stop now" }, enter: "Enter the 16 letters", turnOn: "Turn on" },
  letter: {
    back: "Letters", from: "From", when: "When", todayAt: "today, {t}", files: "Files", cut: "The letter is longer: the rest is in Gmail.", mine: "You", closed: "There is a letter, you forbade reading it.", gone: "This letter is not in the box any more.", what: "What to do",
    reply: { title: "Answer", text: "I prepare the text and send it after your “yes”" }, plan: { title: "Add to the plan", text: "With its day and place" }, matter: { title: "Make it a matter", text: "When one answer is not enough" }, quiet: { title: "It is not important", text: "I remember it for the future" }, quietDone: "Not important any more. I will remember this sender.", soon: "soon", earlier: "Earlier in this correspondence", spam: "from spam",
    remind: { busy: "Setting the reminder", on: "Once, if the letter still waits", stop: "No need", off: { title: "I will not remind you", text: "The letter still waits among the others" }, again: "Remind me", failed: { title: "It did not work", text: "The reminder is not set" }, retry: "Try again" },
  },
  talk: { placeholder: "Ask about the letters…", thinking: "Looking through the letters", empty: { title: "Ask about the letters", text: "“Who wrote about the investment?”, “What does the school want?”" }, emptyPast: { title: "Nothing was asked that day", text: "The letters of that day are on the other side." }, toToday: "To today's mail", notSent: "It did not go. Try once more.", busy: "I am still answering the last question.", noFiles: "Files are not for this chat: ask in words.", earlier: "Show earlier", day: "The mail of today", waits: "{n}, {k} wait for you\n{names}", nobody: "{n}, nobody waits for you", none: "No letters yet today", answer: "Press a key or write in words…", writing: "Preparing the answer", over: "This has changed already. Here is how it stands now." },
}

const ru: MailWords = {
  back: "Назад", title: "Почта", today: "Сегодня", menu: "Меню почты", home: "Главная", again: "Попробовать ещё раз",
  silent: "«Почта» сейчас не отвечает. Письма лежат в ящике, ничего не потеряно.",
  absent: { title: "На этом узле ещё нет «Почты»", text: "Попросите главного агента узла её добавить и вернитесь сюда." },
  day: { pick: "Другой день", back: "Сегодня", legend: "", next: "Следующий месяц", prev: "Предыдущий месяц" },
  sides: { label: "Стороны почты", chat: "Чат", letters: "Письма" },
  letters: {
    waits: "Ждут вас", done: "Разобрано", rest: "Отвечать не нужно", quiet: "Рассылки и уведомления", topics: "Все письма по темам", topicsLine: "С {day}, {n}",
    count: { one: "{n} письмо", few: "{n} письма", many: "{n} писем", other: "{n} письма" }, more: "и ещё {n}", answered: "Вы ответили {at}", marked: "Вы отметили это {at}",
    empty: { title: "Сегодня писем ещё не было", text: "Пока компьютер включён, смотрю каждые десять минут." }, emptyPast: { title: "В этот день писем не было", text: "Выберите другой день в календаре." },
    reading: "Читаю письма: {done} из {total}", sorted: "Все, кто ждал, получили ответ", stopped: "Почта сейчас не читается",
  },
  first: { title: "Почта подключена", reading: "Читаю ваши письма", line: "Разобрал письма с {day}, их {n}.", going: "С {day}: {done} из {total}.", mailings: "Рассылки и реклама", notices: "Уведомления", rest: "Остальные", important: "Важные", show: "Показать важное", when: "Когда присылать сводку", chose: "Вы выбрали: {what}", enter: "Ввести 16 букв" },
  digest: { title: "Утренняя сводка", text: "Одно сообщение в день: кто ждёт вас и что скоро спишут.", off: "Не присылать", soon: "Час запоминаю уже сейчас, сами сводки начнутся со следующей частью почты." },
  allow: {
    title: "Подключить почту", line: "Почта вашего узла", does: { title: "Что я буду делать", text: "Читать всю почту и спам, искать важное" }, sees: { title: "Кто увидит письма", text: "Рассылки отсеет код. Остальные письма прочтёт Claude по вашей подписке" },
    never: { title: "Чего не сделаю без вас", text: "Не отправлю письмо, не удалю, не открою ссылку или файл" }, agree: "Я понимаю, что письма читает Claude", note: "Отключить можно в любой момент. Письма от банка и врача можно закрыть от меня заранее.", go: "Подключить Gmail",
  },
  connect: {
    title: "Подключение", line: "Gmail", twoStep: "Двухэтапная проверка Google включена", create: "Создайте пароль приложения", createHint: "Google покажет 16 букв один раз", open: "Открыть страницу Google", address: "Ваш Gmail", addressHint: "имя@gmail.com",
    host: "Сервер почты (IMAP)", hostHint: "По этому адресу не видно, где живёт его почта. Имя сервера есть в справке вашей почты.", note: "Для букв откроется защищённое окно узла. Обычный пароль от Google там не подойдёт. Отозвать эти 16 букв можно в аккаунте Google.",
    enter: "Ввести 16 букв", opening: "Открываю окно", checking: "Проверяю вход", badAddress: "Это не похоже на адрес.", inBot: "Откройте эту страницу из бота в Telegram: окно открывается только оттуда.", failed: "Окно не открылось. Попробуйте ещё раз.", given: "Буквы получены, проверяю вход",
  },
  box: {
    title: "Настройки почты", works: "Работает", looked: "{address}, смотрел в {at}", notYet: "{address}, ещё не смотрел", urgent: { title: "Срочное сразу", text: "Сроки, деньги, отмены. Ночью молчу" }, digest: { title: "Утренняя сводка", text: "Каждый день в {at}" },
    spam: { title: "Доставать ответы из спама", text: "Перекладывать доказанные во входящие" }, labels: { title: "Ярлыки в Gmail", text: "Те же темы стоят в вашем Gmail" }, closed: "Чьи письма не читать", rules: "Что считать важным", mode: "Как разбирать", modeNow: "обычный", off: "Отключить почту", on: "Включить почту", soon: "скоро", saved: "Сохранено", failed: "Не вышло. Попробуйте ещё раз.",
  },
  offSheet: { title: "Отключить почту?", text: "Пароль сотрётся с узла. Ярлыки и письма останутся на своих местах.", go: "Отключить", stay: "Оставить", done: "Почта отключена", open: "Открыть страницу Google" },
  closed: { title: "Не читать", line: "Настройки почты", by: "закрыто вами {day}", add: "Добавить адрес или папку", note: "Эти письма отсеет код ещё до Claude: он не увидит ни текста, ни темы. В сводке будет только строка «Есть письмо от банка».", empty: "Пока никто не закрыт.", value: "Адрес, домен или папка", valueHint: "@bank.ru", name: "Как назвать", nameHint: "Мой банк", save: "Не читать", cancel: "Отмена", bad: "Не подходит: нужен адрес, домен с @ или имя папки Gmail.", folder: "папка" },
  topics: { title: "По темам", back: "Письма", all: "Всё", waitMe: "Ждут меня", waitThem: "Жду я", head: "Темы", note: "С {day} разобрано {n}.", labels: "Те же ярлыки стоят в вашем Gmail.", add: "Своя тема", addHint: "Например, Теннис", save: "Добавить", cancel: "Отмена", none: "Здесь пока пусто." },
  mode: { title: "Как разбирать", line: "Настройки почты", usual: "Обычный", on: "включён", turbo: "Турбо", key: "нужен ключ", usualLines: ["Письма читает и раскладывает Claude", "По вашей подписке, ключ не нужен", "Письма видит одна компания, Anthropic"], turboLines: ["Ярлыки ставит Jev, Claude читает только важное", "Около 6 центов за 1000 писем", "Jev получает домен отправителя, тему и начало письма, без адресов и файлов"], note: "Письма с закрытых вами адресов не попадут никуда в обоих режимах. Переключить можно в любой день.", keep: "Оставить обычный", soon: "скоро" },
  why: { title: "Сейчас нельзя", line: "Почта", works: { title: "Работает", text: "Сейчас причин нет" }, enter: "Ввести 16 букв", turnOn: "Включить" },
  letter: {
    back: "Письма", from: "От", when: "Когда", todayAt: "сегодня, {t}", files: "Файлы", cut: "Письмо длиннее: остальное в Gmail.", mine: "Вы", closed: "Письмо есть, читать его вы запретили.", gone: "Этого письма в ящике больше нет.", what: "Что сделать",
    reply: { title: "Ответить", text: "Подготовлю текст, отправлю после «да»" }, plan: { title: "Добавить в план", text: "С его днём и местом" }, matter: { title: "Сделать делом", text: "Когда одним ответом не обойтись" }, quiet: { title: "Это не важно", text: "Запомню на будущее" }, quietDone: "Больше не важно. Этого отправителя запомнил.", soon: "скоро", earlier: "Раньше в этой переписке", spam: "из спама",
    remind: { busy: "Ставлю напоминание", on: "Один раз, если письмо ещё ждёт", stop: "Не надо", off: { title: "Не напомню", text: "Письмо осталось среди тех, кто ждёт" }, again: "Напомнить", failed: { title: "Не получилось", text: "Напоминание не поставлено" }, retry: "Ещё раз" },
  },
  talk: { placeholder: "Спросите о письмах…", thinking: "Смотрю письма", empty: { title: "Спросите о письмах", text: "«Кто писал про инвестиции?», «Чего хочет школа?»" }, emptyPast: { title: "В этот день ни о чём не спрашивали", text: "Письма того дня на другой стороне." }, toToday: "К сегодняшней почте", notSent: "Не ушло. Попробуйте ещё раз.", busy: "Ещё отвечаю на прошлый вопрос.", noFiles: "Файлы здесь не разбираю: спросите словами.", earlier: "Показать раньше", day: "Почта за сегодня", waits: "{n}, ждут вас: {k}\n{names}", nobody: "{n}, никто не ждёт ответа", none: "Сегодня писем ещё не было", answer: "Ответьте кнопкой или словами…", writing: "Готовлю ответ", over: "Здесь уже что-то изменилось. Вот как сейчас." },
}

export const mailWords = (lang: string): MailWords => (lang === "ru" ? ru : en)
