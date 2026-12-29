import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { isOff } from "./occurs.mjs"
import { dueAs } from "../day/leave.mjs"
import { atMoment, onToday } from "./pen.mjs"
import { join } from "node:path"

// РАСПИСАНИЕ ЭЛЕМЕНТА — ЧТЕНИЕ И «ПОРА ЛИ» (шаг 465). Правило «бывает ли в этот день» то же, что у календаря ядра
// (cron-calendar.client.tsx). Времена — часы человека этого элемента (1036-3): в файле час, как он сказан, и его пояс, отсюда — час на сегодняшней стене.
//
// 🔒 465-4 (владелец 2026-10-12: «автоматизация рабочего процесса не должна приводить к сборке проекта … Только строительный
// процесс должен приводить к сборке»). Два файла разной природы:
// - `OWN-SERVICE-PROPS/CRON.json` (git) — что элемент УМЕЕТ: каталог событий (код) и `seed` — пример расписания для нового элемента.
//   Меняется только строительным процессом.
// - `data/cron.json` (вне git) — РАСПИСАНИЕ человека: `schedules`, `repeatsPaused`. Рабочий процесс: агент правит этот файл, и всё —
//   ни кода, ни коммита, ни сборки; сервер читает его раз в минуту.
// ✗ Оплачено: расписание лежало в git, а текст напоминания нельзя было вписать — агент на «напомни про день рождения» написал код,
// коммит и попросил пересобрать элемент.

export type CronRepeat = "once" | "daily" | "weekdays" | "weekly" | "monthly" | "yearly"
export type CronEvent = { id: string; name: string; description: string }
// `saidAt` — когда человек это сказал (ISO): третье время прежнего календаря (Telegram Desk, шаг 148-1), его видно в календаре ядра.
export type CronSchedule = {
  id: string; event: string; name?: string; message?: string; saidAt?: string
  time: string; repeat: CronRepeat; start: string; until?: string; enabled: boolean
  /** 821: the project of the Mini App's catalog this entry works for — `<group>` or `<group>/<item>` (tg/_data/projects.json). */
  project?: string
  /** 912-5: the file of the Mini App's Projects this entry belongs to (it holds the entry's id) — its minute moves that file. */
  thread?: string
  /** 912-5: the planned step of that file this entry is the clock of. */
  step?: string
  /** 1011-3: the check carries a question of the engine — its id in `tg_questions`. */
  ask?: string
  /** 1015: the letter of the node's mail this entry reminds of (`lib/mail/remind.mjs`). */
  letter?: string
  /** 1003: set by the clock on a run after a restart — the hour the entry was meant for (`late.mjs`); never written into the schedule. */
  lateFrom?: string
  /** 1009: when to set off for it on that day — its reminder comes then, not at its own minute (`lib/day/leave.mjs`, written by `lib/day/keep.mjs`). */
  leave?: { day: string; for: string; time: string; minutes: number; by: string }
  /** 1009: set by the clock on a run of that minute; never written into the schedule. */
  dueFrom?: string
  /** 1036-3 (`moment.cjs`): the zone the hour was said in; `at` — the moment itself, when it was said as a distance; `of` — the place whose clock it goes by; `said` — what was
   *  said, when today's wall shows another hour: in memory alone. */
  tz?: string; at?: string; of?: string
  said?: { start: string; time: string; tz?: string; shown: string }
}
export type CronPlan = { repeatsPaused: boolean; events: CronEvent[]; schedules: CronSchedule[] }

/** What an entry says in its minute: its words, or its name when it was kept with a name alone. What was taken into the calendar is never silent there (core step 1036-5). */
export const wordsOf = (s: Pick<CronSchedule, "message" | "name">): string => s.message?.trim() || s.name?.trim() || ""
/** Встроенное событие: отправить человеку текст `message` записи. Новое напоминание = запись, а не код. */
export const TELEGRAM_MESSAGE = "telegram-message"
/** Встроенное событие (шаг узла 636): разбудить СВОЕГО агента с текстом `message` записи — `lib/cron/wake.ts`. */
export const AGENT_TASK = "agent-task"
/** Встроенное событие (шаг узла 636-8): слова записи — в главный чат узла дверью ядра, без модели — `lib/cron/notice.ts`. */
export const NODE_NOTICE = "node-notice"

// 636 (владелец узла 2026-11-03, «напомни мне через неделю про день рождения мамы»): `yearly` — день и месяц `start`.
const REPEATS = new Set(["once", "daily", "weekdays", "weekly", "monthly", "yearly"])

/** Папка элемента: собранный сервер делает chdir в свою сборку, поэтому сначала ELEMENT_DIR. */
export const elementDir = () => process.env.ELEMENT_DIR?.trim() || process.cwd()
export const scheduleFile = () => join(elementDir(), "data", "cron.json")

const readJson = (file: string): Record<string, unknown> | null => {
  try { return JSON.parse(readFileSync(file, "utf8")) } catch { return null }
}

/**
 * Нет расписания человека — создать его один раз из `seed` (первый старт элемента = «регистрация»). Зовётся при старте сервера.
 * 465-5 (владелец 2026-10-12: «Новому пользователю … одной автоматической задачей через 24 часа после регистрации»): запись засева
 * с `afterHours` становится разовой на «сейчас + N часов» — это сам момент (1036-3): часов на стене для него знать не нужно.
 */
export function seedSchedule(now = new Date()): boolean {
  if (existsSync(scheduleFile())) return false
  const catalog = readJson(join(elementDir(), "OWN-SERVICE-PROPS", "CRON.json"))
  const seed = catalog?.seed as { repeatsPaused?: boolean; schedules?: (Partial<CronSchedule> & { afterHours?: number })[] } | undefined
  if (!seed) return false
  const schedules = (seed.schedules ?? []).map(({ afterHours, ...s }) => {
    if (typeof afterHours !== "number") return s
    return { ...s, repeat: "once", ...atMoment(now.getTime() + afterHours * 3_600_000) }
  })
  mkdirSync(join(elementDir(), "data"), { recursive: true })
  writeFileSync(scheduleFile(), JSON.stringify({ repeatsPaused: seed.repeatsPaused === true, schedules }, null, 2) + "\n")
  return true
}

export function readPlan(): CronPlan | null {
  const catalog = readJson(join(elementDir(), "OWN-SERVICE-PROPS", "CRON.json"))
  const own = readJson(scheduleFile())
  if (!catalog && !own) return null
  const schedules = ((Array.isArray(own?.schedules) ? own.schedules : []) as CronSchedule[])
    .filter((s) => s && typeof s.id === "string" && /^\d{2}:\d{2}$/.test(s.time) && REPEATS.has(s.repeat) && /^\d{4}-\d{2}-\d{2}$/.test(s.start))
    .map((s) => onToday(s))
  const events = (Array.isArray(catalog?.events) ? catalog.events : []) as CronEvent[]
  return { repeatsPaused: own?.repeatsPaused === true, events, schedules }
}

// 912-2: the day rule lives in one plain module, read by this server and by the scripts (`npm run projects`).
export { ymd, hm, occursOn, isOff } from "./occurs.mjs"

/** Расписания, которым пора в эту минуту. */
export function dueAt(plan: CronPlan, minute: Date): CronSchedule[] {
  return plan.schedules.filter((s) => !isOff(plan, s) && dueAs(s, minute) !== null)
}
