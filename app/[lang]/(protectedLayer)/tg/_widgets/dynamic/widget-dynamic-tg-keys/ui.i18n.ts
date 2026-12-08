// Words of the Mini App's «Ключи» — the element's third-party keys (core step 927). `en` base, `ru` translation.

export type KeysUi = {
  title: string; line: string; loading: string; failed: string; openFailed: string; empty: string
  setShort: string; none: string; stripe: string; opening: string; inBot: string
}

const en: KeysUi = {
  title: "Keys", line: "the element's third-party keys", loading: "Loading…", failed: "Not loaded: {reason}",
  openFailed: "The form did not open: {reason}",
  empty: "This element declares no third-party keys. When its agent adds one, it appears here.",
  setShort: "set", none: "not set", stripe: "Stripe", opening: "opening…", inBot: "Open the Mini App from the element's bot in Telegram",
}

const ru: KeysUi = {
  title: "Ключи", line: "сторонние ключи элемента", loading: "Загрузка…", failed: "Не загрузилось: {reason}",
  openFailed: "Форма не открылась: {reason}",
  empty: "Элемент не объявил сторонних ключей. Когда агент добавит ключ, он появится здесь.",
  setShort: "задан", none: "не задан", stripe: "Stripe", opening: "открываю…", inBot: "Откройте мини-приложение из бота элемента в Telegram",
}

const ALL: Record<string, KeysUi> = { en, ru }
export const keysUi = (lang: string): KeysUi => ALL[lang] ?? en
