// Words of the Mini App's «Почта» — the mailbox this element writes from (core step 1011-7). `en` base, `ru` translation.

export type MailUi = {
  title: string; line: string; loading: string; again: string; inBot: string
  /** what the box is now: the word on its row */
  states: { live: string; password: string; refused: string; unreachable: string }
  lead: string; address: string; addressHint: string; sign: string; signHint: string; next: string; checking: string; cancel: string
  servers: string; serversHint: string; imap: string; smtp: string; port: string; badAddress: string
  password: string; passwordNew: string; opening: string; openFailed: string
  app: { google: string; apple: string }
  other: string; moves: string; movesHint: string; signRow: string; noSign: string
  live: string; absent: string; silent: string
}

const en: MailUi = {
  title: "Mail", line: "where letters go from", loading: "Asking the mailbox…", again: "Check again", inBot: "Open the Mini App from the element's bot in Telegram",
  states: { live: "works", password: "no password yet", refused: "password refused", unreachable: "no answer" },
  lead: "Letters go from this address, and answers are looked for in it, the spam folder too. No letter leaves before your «yes».",
  address: "Mailbox address", addressHint: "name@example.com", sign: "How to sign", signHint: "Your name, as people will see it", next: "Next", checking: "Checking…", cancel: "Cancel",
  servers: "The mail servers", serversHint: "This domain does not say where its mail lives. The two names are on your mail provider's help page.", imap: "Incoming, IMAP", smtp: "Outgoing, SMTP", port: "Port", badAddress: "This does not look like a mail address",
  password: "Enter the password", passwordNew: "Change the password", opening: "opening…", openFailed: "The form did not open: {reason}",
  app: { google: "Google takes an app password here, not your usual one: 16 letters, made in your Google account when two-step verification is on. The form has the link.", apple: "Apple takes an app-specific password here, not your usual one. It is made in your Apple account, under «Sign-In and Security»." },
  other: "Another mailbox", moves: "Take answers out of spam", movesHint: "I move them to the inbox", signRow: "Signature", noSign: "only the address",
  live: "Both ways are open: letters go out and answers come in.", absent: "There is no mail on this node yet. It comes with a Fractera update.", silent: "The mail of this node does not answer now. Try again in a minute.",
}

const ru: MailUi = {
  title: "Почта", line: "откуда уходят письма", loading: "Спрашиваю ящик…", again: "Проверить ещё раз", inBot: "Откройте мини-приложение из бота элемента в Telegram",
  states: { live: "работает", password: "нет пароля", refused: "пароль не подошёл", unreachable: "не отвечает" },
  lead: "С этого адреса уходят письма, в нём же ищутся ответы, и в спаме тоже. Без твоего «да» не уйдёт ни одно письмо.",
  address: "Адрес ящика", addressHint: "name@example.com", sign: "Как подписывать", signHint: "Имя, которое увидят люди", next: "Дальше", checking: "Проверяю…", cancel: "Отмена",
  servers: "Почтовые серверы", serversHint: "Домен не говорит, где живёт его почта. Оба имени есть на странице помощи твоего почтового сервиса.", imap: "Входящие, IMAP", smtp: "Исходящие, SMTP", port: "Порт", badAddress: "Это не похоже на почтовый адрес",
  password: "Ввести пароль", passwordNew: "Сменить пароль", opening: "открываю…", openFailed: "Форма не открылась: {reason}",
  app: { google: "Google пускает сюда только с паролем приложения, обычный не подойдёт. Это 16 букв, их создают в аккаунте Google при включённой двухэтапной проверке. Ссылка есть в форме.", apple: "Apple пускает сюда только с паролем приложения, обычный не подойдёт. Его создают в аккаунте Apple, раздел «Вход и безопасность»." },
  other: "Другой ящик", moves: "Доставать ответы из спама", movesHint: "Сам переложу во входящие", signRow: "Подпись", noSign: "только адрес",
  live: "Открыто в обе стороны: письма уходят, ответы приходят.", absent: "На этом узле ещё нет почты. Она придёт с обновлением Fractera.", silent: "Почта узла сейчас не отвечает. Попробуй через минуту.",
}

const ALL: Record<string, MailUi> = { en, ru }
export const mailUi = (lang: string): MailUi => ALL[lang] ?? en
