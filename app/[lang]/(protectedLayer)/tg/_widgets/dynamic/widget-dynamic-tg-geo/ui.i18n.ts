// Words of the Mini App's «Geo» — the reminders by place around the person (node step 918). `en` base, `ru` translation.
import type { Plural } from "../../../_libs/words"

export type GeoUi = {
  title: string; line: string; loading: string; failed: string; empty: string
  numbers: { total: Plural; inRadius: string; today: Plural }
  radiiLabel: string
  /** each circle: its class word (on the chosen tab) and its size */
  radii: Record<"150" | "1000" | "5000" | "10000", { name: string; size: string }>
  /** `{m}` — the accuracy in metres, `{ago}` — how fresh the point is */
  here: string; now: string; minutes: string
  ask: string; asking: string; denied: string; settings: string; unavailable: string
  kinds: { note: string; plan: string }
  /** `{title}` — the matter's title */
  matter: string
  /** `{n}` — how many lie farther, `{r}` — the circle; `beyondAll` — past the huge circle, nothing larger to switch to */
  beyond: Plural; beyondAll: Plural
  /** `{r}` — the circle */
  noneInside: string
}

const en: GeoUi = {
  title: "Geo", line: "Reminders by place — what lies around you", loading: "Loading…", failed: "The reminders did not load — try again.",
  empty: "No reminders by place yet. Tell the agent in the chat: «remind me when I'm near …» — it sets one.",
  numbers: { total: { one: "reminder", other: "reminders" }, inRadius: "in the circle", today: { other: "fired today" } },
  radiiLabel: "Circle",
  radii: { 150: { name: "Small", size: "150 m" }, 1000: { name: "Medium", size: "1 km" }, 5000: { name: "Large", size: "5 km" }, 10000: { name: "Huge", size: "10 km" } },
  here: "You are here · accuracy {m} m · {ago}", now: "just now", minutes: "{n} min ago",
  ask: "Show what is near", asking: "Finding where you are…", denied: "No access to your location — allow it for this bot in Telegram's settings",
  settings: "Settings", unavailable: "Location is not available on this device",
  kinds: { note: "note", plan: "plan" }, matter: "matter «{title}»",
  beyond: { one: "{n} more — farther than {r}. Switch the circle to see it.", other: "{n} more — farther than {r}. Switch the circle to see them." },
  beyondAll: { one: "{n} more — farther than {r}.", other: "{n} more — farther than {r}." },
  noneInside: "Nothing within {r}.",
}

const ru: GeoUi = {
  title: "Geo", line: "Напоминания по месту — что лежит вокруг тебя", loading: "Загружаю…", failed: "Напоминания не загрузились — попробуй ещё раз.",
  empty: "Напоминаний по месту пока нет. Скажи агенту в чате: «напомни, когда буду рядом с …» — он поставит.",
  numbers: { total: { one: "напоминание", few: "напоминания", other: "напоминаний" }, inRadius: "в радиусе", today: { one: "сработало сегодня", few: "сработали сегодня", other: "сработало сегодня" } },
  radiiLabel: "Радиус",
  radii: { 150: { name: "Малый", size: "150 м" }, 1000: { name: "Средний", size: "1 км" }, 5000: { name: "Большой", size: "5 км" }, 10000: { name: "Огромный", size: "10 км" } },
  here: "Ты здесь · точность {m} м · {ago}", now: "только что", minutes: "{n} мин назад",
  ask: "Показать, что рядом", asking: "Определяю, где ты…", denied: "Нет доступа к геопозиции — разреши её этому боту в настройках Telegram",
  settings: "Настройки", unavailable: "Геопозиция недоступна на этом устройстве",
  kinds: { note: "заметка", plan: "план" }, matter: "дело «{title}»",
  beyond: { one: "Ещё {n} — дальше {r}. Переключи радиус, чтобы увидеть.", few: "Ещё {n} — дальше {r}. Переключи радиус, чтобы увидеть.", many: "Ещё {n} — дальше {r}. Переключи радиус, чтобы увидеть.", other: "Ещё {n} — дальше {r}. Переключи радиус, чтобы увидеть." },
  beyondAll: { one: "Ещё {n} — дальше {r}.", other: "Ещё {n} — дальше {r}." },
  noneInside: "В радиусе {r} ничего нет.",
}

const ALL: Record<string, GeoUi> = { en, ru }
export const geoUi = (lang: string): GeoUi => ALL[lang] ?? en
