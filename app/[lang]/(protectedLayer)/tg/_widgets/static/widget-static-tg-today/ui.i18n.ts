// Words of the screen «Карта дня» of this element's Mini App (core step 987-0). `en` is the base, `ru` the translation; the server picks one.

export type TodayUi = { back: string; soon: string; title: string }

const en: TodayUi = { back: "Today", soon: "Coming soon", title: "Day map" }

const ru: TodayUi = { back: "Сегодня", soon: "Скоро появится", title: "Карта дня" }

const ALL: Record<string, TodayUi> = { en, ru }
export const todayUi = (lang: string): TodayUi => ALL[lang] ?? en
