// Words of the Mini App's «Ключи» — the element's third-party keys (core step 927). `en` base, `ru` translation.

export type KeysUi = {
  title: string; line: string; loading: string; failed: string; empty: string; note: string
  /** `{t}` — the last four characters of a long key */
  set: string; setShort: string; core: string; none: string; stripe: string
  enter: string; change: string; opening: string; where: string; inBot: string
  /** what a familiar key is for, in the person's language; any other key shows its `.env.example` comment */
  known: Record<string, string>
}

const en: KeysUi = {
  title: "Keys", line: "the element's third-party keys", loading: "Loading…", failed: "Not loaded: {reason}",
  empty: "This element declares no third-party keys. When its agent adds one, it appears here.",
  note: "A key goes into the node's secure form, never through the chat; the element restarts with it.",
  set: "set · …{t}", setShort: "set", core: "the node's key serves it", none: "not set", stripe: "on its own Stripe screen",
  enter: "Enter", change: "Replace", opening: "Opening…", where: "Where to get it", inBot: "Open the Mini App from the element's bot in Telegram",
  known: { OPENAI_API_KEY: "Voice input and translations of this element" },
}

const ru: KeysUi = {
  title: "Ключи", line: "сторонние ключи элемента", loading: "Загрузка…", failed: "Не загрузилось: {reason}",
  empty: "Элемент не объявил сторонних ключей. Когда агент добавит ключ, он появится здесь.",
  note: "Ключ уходит в защищённую форму узла, мимо чата; элемент перезапустится с ним.",
  set: "задан · …{t}", setShort: "задан", core: "работает ключ узла", none: "не задан", stripe: "на своём экране Stripe",
  enter: "Ввести", change: "Заменить", opening: "Открываю…", where: "Где взять", inBot: "Откройте мини-приложение из бота элемента в Telegram",
  known: { OPENAI_API_KEY: "Голосовой ввод и переводы этого элемента" },
}

const ALL: Record<string, KeysUi> = { en, ru }
export const keysUi = (lang: string): KeysUi => ALL[lang] ?? en
