// ЗАПУСК СЕРВЕРА — ЭЛЕМЕНТ ЗАБИРАЕТ НАСТРОЙКИ ПРОЕКТА У CONFIG (шаг 299-6) И ПОДПИСЫВАЕТСЯ НА ЕГО СИГНАЛ (шаг 306).
//
// При запуске элемент спрашивает версию и, если она сменилась, забирает настройки (копия пишется до первых запросов). После
// сохранения архитектором CONFIG пришлёт «версия сменилась» на `/api/settings/changed`, и элемент заберёт новое сам. CONFIG нет у
// узла (переменная пуста) — элемент живёт своими файлами. Оформление — собственный DESIGN-CONFIG элемента, его пишет сам элемент.
// 🔒 Сигнал — решение владельца 2026-09-26. Действие только в ответ на сохранение человеком. 🪦 Опрос раз в минуту отменён
// владельцем 2026-09-25 и остаётся отменённым: опроса CONFIG здесь нет.
// 465 (владелец 2026-10-12, подтверждено): единственный таймер — расписание элемента `OWN-SERVICE-PROPS/CRON.json`, проверка раз в
// минуту (`lib/cron/runner.ts`). Нет файла — таймер ничего не делает.
// 314-2: имя подписчика — из паспорта элемента (`lib/own-id.ts`), а не "root": у источника одна запись на имя.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return
  // 1034: the person's clock before the first hour is read — the calendar, the day of a matter and every «today» below count in it
  const { setClock } = await import("./lib/clock.mjs")
  const clock = setClock()
  if (clock.from === "machine") console.warn(`[clock] nobody said the person's time zone: this element lives by the machine's, ${clock.tz}`)
  else console.log(`[clock] ${clock.tz} (the ${clock.from}'s)`)
  // 869: the element's .env.local is applied at start and followed — a key a screen writes is live without a deploy.
  const { startLiveEnv } = await import("./lib/live-env.mjs")
  startLiveEnv()
  // Node step 983-2: a server started in the BUILDER'S COPY of this element (`.builder`, its `.env.local` says ELEMENT_COPY=1) only shows pages. Its
  // clock would be the element's second one — every reminder sent twice, the starter letter written again — and CONFIG keeps one listener
  // per name: the live server would stop hearing the project's settings.
  if (process.env.ELEMENT_COPY) return console.log("[copy] the builder's copy of this element: no clock, no signals of CONFIG")
  const { startCron } = await import("./lib/cron/runner")
  startCron()
  const { ownId } = await import("./lib/own-id")
  const who = ownId()
  if (!who) console.warn("[settings] у элемента нет имени (паспорт OWN-SERVICE-PROPS/ → id или ITEM_ID) — на сигналы не подписываюсь")
  if (process.env.CONFIG_SERVICE_URL?.trim()) {
    const { pullProjectSettings } = await import("./lib/project-settings")
    const r = await pullProjectSettings()
    if (r.ok) console.log(`[settings] настройки проекта: ${r.changed ? "получена новая копия" : "копия актуальна"} (${r.version})`)
    else console.warn(`[settings] элемент настроек не ответил: ${r.reason} — работаю по прежней копии`)
    const { subscribeToConfig } = await import("./lib/settings-listener")
    const s = who ? await subscribeToConfig(who) : { ok: false as const, reason: "no-id" }
    if (s.ok) console.log(`[settings] подписан на сигнал CONFIG: ${s.url}`)
    else console.warn(`[settings] подписка на сигнал CONFIG не удалась: ${s.reason}${"detail" in s && s.detail ? ` (${s.detail})` : ""} — правки дойдут при следующем запуске`)
  }
}
