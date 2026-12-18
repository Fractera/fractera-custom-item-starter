// Words of the screens «План», «Дела» and «Геохрон» of this element's Mini App (core step 987-0). `en` is the base, `ru` the translation;
// the server picks one language.

export type TodayUi = { back: string; soon: string; titles: Record<"plan" | "deeds" | "geochron", string> }

const en: TodayUi = { back: "Today", soon: "Coming soon", titles: { plan: "Plan", deeds: "Matters", geochron: "Geochron" } }

const ru: TodayUi = { back: "Сегодня", soon: "Скоро появится", titles: { plan: "План", deeds: "Дела", geochron: "Геохрон" } }

const ALL: Record<string, TodayUi> = { en, ru }
export const todayUi = (lang: string): TodayUi => ALL[lang] ?? en
