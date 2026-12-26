// The words of the branch «browser» — the screens 4, 5, 6 and 25, 26 Roma agreed (Telegram 4571–4577, 4664). Two languages, as the Mini App's.
import type { Reason } from "@/lib/browser/face"

type Said = { title: string; text: string }
export type BrowserWords = {
  back: string; title: string; line: string
  mine: Said; self: Said
  ready: Said; readyNoName: string; checked: string; claude: string; checkNow: string; notChecked: Said; checking: Said
  /** the switch is off and the last look found the browser not ready (the agreed screen 6) */
  notYet: string; lack: Record<Reason, string>
  why: Record<Reason, Said>; seenAs: string; now: string; whyTitle: string; whyLine: string; whyWork: string
  other: string; consents: string; journal: string; soon: string
  connect: Said; later: string; help: string
  silent: string; again: string; stale: string; failed: string; notOwner: string
  journalLine: string; journalNone: string; you: string; allowed: string; refused: string; more: string; did: Record<string, string>
}

const en: BrowserWords = {
  back: "Back", title: "Work in the browser", line: "The browser of your node",
  mine: { title: "My browser", text: "Visit sites in your Chrome while we talk" },
  self: { title: "Act by itself in matters", text: "Write to people in your name when you are away. You set the limits in each matter" },
  ready: { title: "Connected", text: "Chrome on the laptop, “{name}”" }, readyNoName: "Chrome on the laptop", checked: "Checked {ago}", claude: "Claude account {account}", checkNow: "Check now",
  notChecked: { title: "I could not check it", text: "“Browser” did not answer. Try once more" },
  checking: { title: "Checking", text: "It takes a few seconds" },
  notYet: "Not connected",
  lack: { forbidden: "Forbidden by you", chrome_closed: "Chrome on the laptop is closed", away: "The laptop is asleep or offline", no_extension: "The Claude extension is not found", not_seen: "The extension is signed in with another account", choose: "There are several browsers, choose one", claude_limit: "Claude's limit is used up, I cannot check" },
  why: {
    forbidden: { title: "Forbidden by you", text: "Move the switch and I start" },
    chrome_closed: { title: "Chrome is closed", text: "Open it on the laptop, I will see it myself" },
    away: { title: "The laptop is asleep or offline", text: "I go on when it wakes up" },
    no_extension: { title: "No extension", text: "We install it together, it takes a few minutes" },
    not_seen: { title: "Signed in with another account", text: "The extension is there, but not signed in with the node's account" },
    choose: { title: "Choose the browser", text: "There are several under the new account. Say which one I work in" },
    claude_limit: { title: "Claude's limit is used up", text: "I go on when it renews" },
  },
  seenAs: "The extension is there, but not signed in as {account}", now: "now", whyTitle: "Not now", whyLine: "My browser", whyWork: "Everything is ready: there is no reason to stop now",
  other: "Choose another browser", consents: "My consents by site", journal: "Journal: where it was and what it did", soon: "soon",
  connect: { title: "Let us connect the browser first", text: "It takes Google Chrome on a computer and the Claude extension. I lead you step by step and check each one myself." }, later: "Later", help: "Help me connect",
  silent: "“Browser” does not answer now", again: "Try again", stale: "Telegram's signature is out of date. Close the app and open it again.", failed: "It did not go through. Try again.", notOwner: "Only the owner of the node moves this switch.",
  journalLine: "Where I was and what I did", journalNone: "Nothing yet: I have not opened a site in your Chrome", you: "Main agent", allowed: "allowed", refused: "refused", more: "Show earlier",
  did: { open: "opened", read: "read", fill: "filled in", send: "sent", buy: "bought" },
}

const ru: BrowserWords = {
  back: "Назад", title: "Работа в браузере", line: "Браузер вашего узла",
  mine: { title: "Мой браузер", text: "Заходить на сайты в вашем Chrome, пока мы разговариваем" },
  self: { title: "Действовать самому в делах", text: "Писать людям от вашего имени, когда вас нет рядом. Рамку вы задаёте в каждом деле" },
  ready: { title: "На связи", text: "Chrome на ноутбуке, «{name}»" }, readyNoName: "Chrome на ноутбуке", checked: "Проверено {ago}", claude: "Аккаунт Claude {account}", checkNow: "Проверить сейчас",
  notChecked: { title: "Проверить не вышло", text: "«Браузер» не ответил. Попробуйте ещё раз" },
  checking: { title: "Проверяю", text: "Это несколько секунд" },
  notYet: "Не подключён",
  lack: { forbidden: "Запрещено вами", chrome_closed: "Chrome на ноутбуке закрыт", away: "Ноутбук спит или без сети", no_extension: "Расширение Claude не найдено", not_seen: "В расширении другой аккаунт", choose: "Браузеров несколько, выберите один", claude_limit: "Лимит Claude исчерпан, проверить не могу" },
  why: {
    forbidden: { title: "Запрещено вами", text: "Сдвиньте переключатель, и я начну" },
    chrome_closed: { title: "Chrome закрыт", text: "Откройте его на ноутбуке, я увижу сам" },
    away: { title: "Ноутбук спит или без сети", text: "Продолжу, когда он проснётся" },
    no_extension: { title: "Расширения нет", text: "Поставим вместе, это несколько минут" },
    not_seen: { title: "Вход под другим аккаунтом", text: "Расширение есть, но вход не под аккаунтом узла" },
    choose: { title: "Выберите браузер", text: "Под новым аккаунтом их несколько. Скажите, в каком мне работать" },
    claude_limit: { title: "Лимит Claude исчерпан", text: "Продолжу, когда он обновится" },
  },
  seenAs: "Расширение есть, но никто не вошёл как {account}", now: "сейчас", whyTitle: "Сейчас нельзя", whyLine: "Мой браузер", whyWork: "Всё готово: сейчас причин нет",
  other: "Выбрать другой браузер", consents: "Мои согласия по сайтам", journal: "Журнал: где был и что сделал", soon: "скоро",
  connect: { title: "Сначала подключим браузер", text: "Нужен Google Chrome на компьютере и расширение Claude. Проведу по шагам и сам проверю каждый." }, later: "Позже", help: "Помочь подключить",
  silent: "«Браузер» сейчас не отвечает", again: "Попробовать ещё раз", stale: "Подпись Telegram устарела. Закройте приложение и откройте его снова.", failed: "Не вышло. Попробуйте ещё раз.", notOwner: "Этот переключатель двигает только владелец узла.",
  journalLine: "Где был и что сделал", journalNone: "Пока пусто: в вашем Chrome я ещё не открывал сайтов", you: "Главный агент", allowed: "разрешено", refused: "отказано", more: "Показать раньше",
  did: { open: "открыть", read: "прочитать", fill: "заполнить", send: "отправить", buy: "купить" },
}

export const browserWords = (lang: string): BrowserWords => (lang === "ru" ? ru : en)
export const put = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (h, k: string) => (k in v ? String(v[k]) : h))
