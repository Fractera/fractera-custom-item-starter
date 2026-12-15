import { appendFileSync, mkdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { AGENT_TASK, NODE_NOTICE, TELEGRAM_MESSAGE, dueAt, elementDir, hm, readPlan, seedSchedule, ymd, type CronSchedule } from "./due"
import dailyProjectReminder from "./events/daily-project-reminder"
import starterPageLetter from "./events/starter-page-letter"
import { sendToOwner } from "./telegram"
import { runMatterClock, wakeOwnAgent } from "./wake"
import { noticeMainChat } from "./notice"
import { ownSiteUrl } from "../own-site"
import { keepEveryTime, nudgeTogether, runBound, type Bound } from "./events/thread-bound"

// ИСПОЛНИТЕЛЬ РАСПИСАНИЯ ЭЛЕМЕНТА (шаг 465). Владелец 2026-10-12 подтвердил: «сервер элемента РАЗ В МИНУТУ сверяется с часами и
// запускает событие, чьё время пришло … Новых процессов не будет … Если компьютер выключен, запуск пропускается и потом не
// выполняется». 🔒 Это единственный таймер элемента, и служит он только CRON.json: без повторов при ошибке, без опроса чужого.
// Журнал — `data/cron-runs.jsonl` папки элемента (строка на запуск, `slot` = «YYYY-MM-DDTHH:MM» по местным часам); календарь
// ядра читает его, чтобы показать «выполнено / ошибка / пропущено».
// Расписание человека — `data/cron.json` (вне git, рабочий процесс); каталог событий — `OWN-SERVICE-PROPS/CRON.json` (git). 465-4:
// встроенное событие `telegram-message` шлёт текст `message` самой записи — новое напоминание не требует кода и сборки.
// Новое УМЕНИЕ (не текст) = строительный процесс: файл `lib/cron/events/<id>.ts` + строка в EVENTS + запись в `events` каталога
// (навык schedule-cron-automations-calendar-reminders-recurring-and-one-time-tasks).
// 636 (владелец узла 2026-11-03: «Нашей архитектуре никто не может взаимодействовать с какими-либо агентами кроме самих агентов»):
// встроенное `agent-task` будит СВОЕГО агента текстом записи (`wake.ts`); до другого агента и до чужого бота часы не дотягиваются.
// 636-8 (владелец 2026-11-03: «события крон должны приходить не затрагивая искусственный интеллект»): встроенное `node-notice` шлёт слова
// записи в главный чат договорённой дверью ядра (`notice.ts`) — без модели, в свою минуту.
// 912-5 (Roma 3570, 3602): запись, что называет файл Проектов (`thread`), идёт через `events/thread-bound.ts` — ворота (файл закрыт,
// шаг сделан → не срабатывает), обработчик с файлом (кнопка и ссылка в напоминании, бриф в будильнике), потом лента файла.
// 914 (Roma 3744, 3748: «лучше … перестраховаться и поставить на будущее дату»): напоминания по файлам одной минуты уходят ВМЕСТЕ — одно
// сообщение (`nudgeTogether`); затем страховочная линия (`keepEveryTime`) даёт каждому незакрытому и не «тихому» файлу без времени его
// следующую проверку — сразу после минуты, где сработала запись файла, в начале каждого часа и в первую минуту после старта сервера.

type Result = { ok: boolean; detail?: string }
const EVENTS: Record<string, (s: CronSchedule, bound?: Bound) => Promise<Result>> = {
  // `{address}` в тексте — главный адрес элемента (465-5: «…от вашего календаря расположенного в проекте бла-бла-бла»).
  [TELEGRAM_MESSAGE]: async (s) => (s.message?.trim()
    ? sendToOwner(s.message.trim().replaceAll("{address}", ownSiteUrl() ?? `http://localhost:${process.env.PORT ?? ""}`))
    : { ok: false, detail: "no message text" }),
  // 968-C2: a matter's alarm — its own executor (never pasted into the face); an entry of no file — the face, after its turn
  [AGENT_TASK]: (s, bound) => (bound ? runMatterClock(s, bound) : wakeOwnAgent(s)),
  [NODE_NOTICE]: noticeMainChat,
  "daily-project-reminder": dailyProjectReminder,
  // 923 (the owner of the node, Telegram 4398): the starter-page letter 15 minutes after the first start, then only proactivity.
  "starter-page-letter": starterPageLetter,
}

const MINUTE = 60_000
const CATCH_UP = 5 // минут: столько таймер может «проспать» под нагрузкой; запуск после выключения компьютера не догоняется

const logFile = () => join(elementDir(), "data", "cron-runs.jsonl")

// 551-3 (владелец узла 2026-10-20: «switch переключатель использовать автоматизацию или не использовать … В own-service-props должно
// существовать запись»): поле паспорта `automation.cron`. `false` — ни одна запись расписания не выполняется (записи сохранены);
// поля нет или паспорт не читается — включено, как до 551. Читается на каждой минуте (файл маленький): переключатель ядра и слово
// человека агенту действуют без сборки и перезапуска.
function automationOn(): boolean {
  try {
    const p = JSON.parse(readFileSync(join(elementDir(), "OWN-SERVICE-PROPS", "OWN-SERVICE-PROPS.json"), "utf8")) as { automation?: { cron?: unknown } }
    return p.automation?.cron !== false
  } catch {
    return true
  }
}
let lastOn: boolean | null = null

function ranSlots(): Set<string> {
  try {
    return new Set(readFileSync(logFile(), "utf8").split(/\r?\n/).slice(-500).flatMap((l) => {
      try { const r = JSON.parse(l) as { schedule: string; slot: string }; return [`${r.schedule}@${r.slot}`] } catch { return [] }
    }))
  } catch {
    return new Set()
  }
}

function log(rec: Record<string, unknown>) {
  try {
    mkdirSync(join(elementDir(), "data"), { recursive: true })
    appendFileSync(logFile(), JSON.stringify(rec) + "\n")
  } catch (e) {
    console.warn(`[cron] журнал не записан: ${(e as Error).message}`)
  }
}

async function checkMinute(minute: Date) {
  const on = automationOn()
  if (on !== lastOn) {
    if (lastOn !== null || !on) console.log(`[cron] автоматизация ${on ? "включена" : "выключена"} (паспорт, automation.cron)`)
    lastOn = on
  }
  if (!on) return
  const plan = readPlan()
  if (!plan) return
  const ran = ranSlots()
  const slot = `${ymd(minute)}T${hm(minute)}`
  const record = (s: CronSchedule, r: Result) => {
    log({ slot, at: new Date().toISOString(), schedule: s.id, event: s.event, ok: r.ok, detail: r.detail })
    console.log(`[cron] ${slot} ${s.id} → ${r.ok ? "ok" : "ошибка"}${r.detail ? ` (${r.detail})` : ""}`)
  }
  // перезапуск сервера в ту же минуту — второго запуска нет
  const due = dueAt(plan, minute).filter((s) => !ran.has(`${s.id}@${slot}`))
  const together = due.filter((s) => s.thread && s.event === NODE_NOTICE)
  for (const s of due) {
    if (together.includes(s)) continue
    const handler = EVENTS[s.event]
    let r: Result
    try {
      r = !handler ? { ok: false, detail: `no handler for event ${s.event}` } : s.thread ? await runBound(s, handler) : await handler(s)
    } catch (e) {
      r = { ok: false, detail: (e as Error).message }
    }
    record(s, r)
  }
  if (together.length) {
    let results = new Map<string, Result>()
    try { results = await nudgeTogether(together) } catch (e) { for (const s of together) results.set(s.id, { ok: false, detail: (e as Error).message }) }
    for (const s of together) record(s, results.get(s.id) ?? { ok: false, detail: "no result" })
  }
  if (due.some((s) => s.thread) || minute.getMinutes() === 0 || !keptOnce) await keepTime(slot, minute)
}

// 914: the safety line's own line in the run log — `keep-time`, only when it armed something: each file and its next check.
let keptOnce = false
async function keepTime(slot: string, minute: Date) {
  keptOnce = true
  try {
    const armed = await keepEveryTime(minute)
    if (!armed.length) return
    const detail = armed.map((a) => `«${String(a.file.title).slice(0, 60)}» → ${a.entry.start} ${a.entry.time}${a.entry.check > 0 ? ` (check ${a.entry.check})` : ""}${a.why ? ` · ${a.why}` : ""}`).join(" · ")
    log({ slot, at: new Date().toISOString(), schedule: "keep-time", event: "keep-time", ok: true, detail: `${armed.length} file(s) got their next check: ${detail}` })
    console.log(`[cron] ${slot} keep-time → ${armed.length} file(s) got their next check`)
  } catch (e) {
    console.warn(`[cron] keep-time: ${(e as Error).message}`)
  }
}

let started = false

export function startCron() {
  if (started) return
  started = true
  try { seedSchedule() } catch (e) { console.warn(`[cron] пример расписания не создан: ${(e as Error).message}`) }
  const floor = (t: number) => t - (t % MINUTE)
  let last = floor(Date.now()) - MINUTE // текущая минута проверяется на первом тике
  const tick = async () => {
    const now = floor(Date.now())
    const from = Math.max(last + MINUTE, now - (CATCH_UP - 1) * MINUTE)
    last = now
    for (let t = from; t <= now; t += MINUTE) await checkMinute(new Date(t))
  }
  const first = setTimeout(() => {
    void tick()
    setInterval(() => void tick(), MINUTE).unref()
  }, MINUTE - (Date.now() % MINUTE) + 1_000)
  first.unref()
  void tick()
  console.log("[cron] расписание data/cron.json: проверка раз в минуту")
}
