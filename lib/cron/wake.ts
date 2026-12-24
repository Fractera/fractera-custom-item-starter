import { readFileSync } from "node:fs"
import { join } from "node:path"
import { coreUrl } from "../a2a/log"
import { ownId } from "../own-id"
import { elementDir, type CronSchedule } from "./due"
import type { Bound } from "./events/thread-bound"
import { matterModel, matterPerson, offerArtifact, runMatter } from "../matters/dispatch.mjs"

// БУДИЛЬНИК: ЧАСЫ БУДЯТ СВОЕГО АГЕНТА (шаг узла 636). Владелец узла 2026-11-03: «Нашей архитектуре никто не может взаимодействовать
// с какими-либо агентами кроме самих агентов … Если тебе что-то нужно сделать внутри элемента то это взаимодействие где это что-то
// общается с агентом этого элемента а уже агент элемента вызывает процессы для взаимодействия с другими агентами».
// 🔒 Код часов говорит только со СВОИМ агентом: дверь ядра `/api/agents/wake` с ключом узла, `service` = `from` = id этого элемента,
// `reason: "alarm"` — без вопроса человеку (владелец: «Не спрашивать»). Ядро отказывает будильнику для чужого агента. Слова для
// человека агент передаёт оркестратору сам — `npm run tell-core -- --alarm "…"`; ни чужого бота, ни чужой двери у часов нет.
// Первое слово — «Working process:»: будильник — это работа (меняются только данные). 910-2: у каждого элемента одна сессия, слово
// только говорит, что это за запрос.

export function elementId(): string | null {
  try {
    const p = JSON.parse(readFileSync(join(elementDir(), "OWN-SERVICE-PROPS", "OWN-SERVICE-PROPS.json"), "utf8")) as { id?: unknown }
    if (typeof p.id === "string" && p.id.trim()) return p.id.trim()
  } catch { /* паспорта нет в папке элемента — имя из окружения */ }
  return ownId()
}

/** Текст пробуждения: что сработало и что с этим делать. Английский — слой для агента; слова человека — как он их сказал. */
export function alarmText(s: CronSchedule, bound?: Bound): string {
  const word = "Working process:"
  const said = s.saidAt ? `, set ${s.saidAt}` : ""
  return `${word} Your alarm fired — the calendar entry «${s.name ?? s.id}» (id ${s.id}${said}; ${s.start} ${s.time}, repeat ${s.repeat}). ` +
    `Its words: «${(s.message ?? "").trim()}». Do what the entry asks. Words for the person go to the core's main agent: ` +
    `npm run tell-core -- --alarm "<the words>" (skill schedule-cron-automations-calendar-reminders-recurring-and-one-time-tasks). ` +
    (bound ? fileWords(s, bound) : "") +
    "Nothing else: no plan, no build. Then finish as usual."
}

/** 912-5: the alarm of a file's step carries the file as it stands at the minute — go on from it, write what happened into it. */
function fileWords(s: CronSchedule, bound: Bound): string {
  const where = s.step ? `the event ${s.step} of the matter «${bound.title}»` : `the nearest event of the matter «${bound.title}»`
  const close = s.step ? `npm run projects -- mark ${s.step} done --result "<what came of it>"` : `npm run projects -- record ${s.thread} found "<what came of it>"`
  return `This entry is ${where} (Mini App ${bound.href}); its brief at this minute: ${bound.brief ?? "npm run projects -- brief " + s.thread}. ` +
    `When it is done: ${close}; a new time — npm run projects -- next|event … --at. `
}

/**
 * 968-C2 (Roma 1121: «a matter's work runs in that matter's own session»): an alarm of a file — a matter — goes to THAT MATTER'S
 * executor (a headless run of this agent with the matter's conversation, started by the core), never pasted into the face. The text is
 * for the executor: the entry and its words, the file at this minute, how to keep the step and where to answer; the skill is
 * `matter-executor`. An entry of no file still wakes the face (`wakeOwnAgent`), after its turn (the core, 968-C3).
 */
export async function runMatterClock(s: CronSchedule, bound: Bound): Promise<{ ok: boolean; detail: string }> {
  if (!s.thread || !s.message?.trim()) return { ok: false, detail: "no matter or no message text" }
  const { chatSql } = await import("../chat/server")
  const tg = await matterPerson(chatSql, s.thread)
  const { model, effort, by } = await matterModel(chatSql, s.thread)
  const step = s.step ? `npm run projects -- mark ${s.step} done --result "<what came of it>"` : `npm run projects -- record ${s.thread} found "<what came of it>"`
  const text = `Your matter's clock fell due: the calendar entry «${s.name ?? s.id}» (id ${s.id}; ${s.start} ${s.time}, repeat ${s.repeat}). ` +
    `Its words: «${s.message.trim()}». The matter at this minute: ${bound.brief ?? `npm run projects -- brief ${s.thread}`}. Do what the entry asks. ` +
    `When it is done: ${step}; the next time — npm run projects -- next ${s.thread} "<the event>" --at …. ` + offerArtifact(s.thread, tg) +
    (tg ? `Words for the person: npm run projects -- reply "<your words>" --gist "<one paragraph of their gist>" --chat ${tg} --open ${s.thread}.` : `Only in this talk, no Telegram: npm run chat -- save --chat ${s.thread} --via node --author executor --role assistant --text "<your words>".`)
  const r = (await runMatter(chatSql, { chat: s.thread, title: bound.title, text, why: "clock", model, effort, by })) as { ok: boolean; started?: boolean; queued?: number; reason?: string; noDoor?: boolean }
  // an older core: the alarm goes its old road into the face — late and mid-dialogue, but never lost
  if (r.noDoor) return wakeOwnAgent(s, bound)
  if (!r.ok) return { ok: false, detail: `the matter's executor: ${r.reason}` }
  return { ok: true, detail: r.started ? "the matter's executor started" : `the matter's executor: queued (${r.queued})` }
}

/** Разбудить своего агента. Ответ — для журнала запусков (`data/cron-runs.jsonl`): календарь ядра покажет его. */
export async function wakeOwnAgent(s: CronSchedule, bound?: Bound): Promise<{ ok: boolean; detail: string }> {
  if (!s.message?.trim()) return { ok: false, detail: "no message text" }
  const me = elementId()
  const core = coreUrl()
  const key = process.env.SETTINGS_SECRET?.trim()
  if (!me) return { ok: false, detail: "this element has no id (OWN-SERVICE-PROPS.json → id)" }
  if (!core) return { ok: false, detail: "the core's address is unknown (NODE_DOMAIN_FILE → logs/runtime.json)" }
  if (!key) return { ok: false, detail: "no node key (SETTINGS_SECRET)" }
  try {
    const r = await fetch(`${core}/api/agents/wake`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-node-key": key },
      body: JSON.stringify({ service: me, from: me, reason: "alarm", about: `alarm: ${s.name ?? s.id}`.slice(0, 300), text: alarmText(s, bound) }),
      signal: AbortSignal.timeout(30_000),
    })
    const b = (await r.json().catch(() => ({}))) as { ok?: boolean; pending?: boolean; already?: boolean; queued?: string; reason?: string; freeMb?: number; perSessionMb?: number }
    if (!b.ok) return { ok: false, detail: `the core answered ${r.status}: ${b.reason ?? "no reason"}${b.reason === "memory" ? ` (free ${b.freeMb} MB, a session needs ${b.perSessionMb} MB)` : ""}` }
    return { ok: true, detail: b.pending ? "the person is asked in Telegram first (the core has no alarm door yet)" : b.already ? "pasted into the agent's live session" : b.queued ? `queued after the ${b.queued} pass` : "the agent woke" }
  } catch (e) {
    return { ok: false, detail: `the core did not answer: ${(e as Error).message}` }
  }
}
