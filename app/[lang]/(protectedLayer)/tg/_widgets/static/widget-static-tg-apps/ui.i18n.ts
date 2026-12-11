// Words of a kind of apps (core step 951). `en` is the base, `ru` the translation; the server picks one language.
type Kind = "telegram" | "android" | "ios"
export type AppsUi = { titles: Record<Kind, string>; lines: Record<Kind, string>; empty: string; none: string; add: string }

const en: AppsUi = {
  titles: { telegram: "Telegram apps", android: "Android apps", ios: "iOS apps" },
  lines: { telegram: "A shop, a booking, a client's account — each with its own building", android: "Each app with its own building, like the site", ios: "Each app with its own building, like the site" },
  empty: "No apps yet", none: "the first one moves this list to the home screen", add: "Add",
}
const ru: AppsUi = {
  titles: { telegram: "Telegram-приложения", android: "Android-приложения", ios: "iOS-приложения" },
  lines: { telegram: "Магазин, бронирование, кабинет клиента — у каждого своё строительство", android: "У каждого приложения своё строительство, как у сайта", ios: "У каждого приложения своё строительство, как у сайта" },
  empty: "Пока ни одного", none: "с первым приложением этот список переедет на главную", add: "Добавить",
}

const ALL: Record<string, AppsUi> = { en, ru }
export const appsUi = (lang: string): AppsUi => ALL[lang] ?? en
