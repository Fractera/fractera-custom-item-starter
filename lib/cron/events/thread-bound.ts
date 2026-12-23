import { MINUTE_FILES_MAX, alarmBrief, armChecks, atMinute, coreDelivered, fileHref, isCheck, keepTimes, minuteText, ownFiles, reviewTask, togetherAtMinute } from "../../projects/clock.mjs"
import { reviewRoute } from "../../matters/hand.mjs"
import { runMatter } from "../../matters/dispatch.mjs"
import { setNext } from "../../projects/threads.mjs"
import { botOf, sendWithButtons, siteOf } from "../../projects/telegram.mjs"
import { catalogOf, readSchedule, saveSchedule } from "../pen.mjs"
import { elementDir, type CronSchedule } from "../due"
import { noticeCore } from "../notice"
import { lateWords } from "../late.mjs"
import { personLang, sendToOwner } from "../telegram"
import { dayMoved, keepDay } from "../../day/keep.mjs"
import { entrySaid } from "../../day/say.mjs"
import { sendDayAsk } from "../../day/send.mjs"

// THE MINUTE OF AN ENTRY THAT NAMES A FILE (node step 912-5; Roma, Telegram 3570: «через четыре часа агент автоматически напоминает
// предоставляет также ссылку на артефакт»; 3602: «крон первичным а про активность вторично»). The runner hands every entry with `thread`
// here instead of calling its handler straight: the gate (a file done or cancelled, a step done, a file's old next step → it does not
// fire), the handler with the file (a nudge carries the file's button and link, an alarm the file's brief), then the timeline — one
// reminder beside its step and the step «в процессе» — only when the handler reached someone. The rules live in
// `lib/projects/clock.mjs` (its samples prove them); this file is the server's executor and the own bot's sender.
// 914 (Roma 3744, 3748): the nudges of one minute go TOGETHER — one message in the own bot with a button per file, one in the main chat
// with each file's link (`nudgeTogether`); and the safety line keeps a time for every file that is not closed and not quiet
// (`keepEveryTime`) — code, no model, riding the same minute (law 465: nothing new ticks).
// The graph mirror is owed, not run, here: the queue column holds it (912-2), the next run of `projects` or a write of the Mini App's
// door flushes it — no timer of its own.

type Row = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any
type Result = { ok: boolean; detail?: string }
/** The file an entry belongs to, as its minute sees it. */
export type Bound = { title: string; href: string; link: string | null; brief: string | null }

/** The server's executor for the tables' functions — the database opens only when an entry names a file. */
async function executor() {
  const { db } = await import("@/lib/db")
  return async (text: string, params: unknown[] = []): Promise<Row[]> =>
    /^\s*(select|with|pragma)\b/i.test(text) ? ((await db.prepare(text).all(...params)) as Row[]) : (await db.prepare(text).run(...params), [])
}

const lang = () => (process.env.NEXT_PUBLIC_SUPPORTED_LANGUAGES ?? "en").split(",")[0].trim() || "en"

/** The whole minute of a bound entry that is not a nudge (an alarm, `agent-task`): the run log's { ok, detail }. */
export async function runBound(s: CronSchedule, handler: (s: CronSchedule, bound: Bound) => Promise<Result>): Promise<Result> {
  const sql = await executor()
  return atMinute(sql, s, async (g: { file: Row; step: Row | null }) => {
    const href = fileHref(g.file, lang())
    const site = siteOf(process.env)
    const brief = s.event === "agent-task" ? await alarmBrief(sql, g) : null
    return handler(s, { title: String(g.file.title), href, link: site ? `${site}${href}` : null, brief })
  })
}

/** The words in the element's own bot with a `web_app` button per file (912-4's sender) — to every id it admitted; no HTTPS site for a
 *  button → the plain words. */
async function nudgeOwnBot(words: string, buttons: { label: string; href: string }[]): Promise<Result> {
  const bot = botOf(process.env)
  if (!bot) return { ok: false, detail: "telegram bot not connected" }
  const sent: string[] = []
  for (const chat of bot.allowed) {
    const r = await sendWithButtons(process.env, { chat, text: words, buttons, max: MINUTE_FILES_MAX })
    if (!r.ok) return sent.length ? { ok: true, detail: `own bot: ${sent.join(", ")}; ${r.detail}` } : sendToOwner(words)
    sent.push(r.detail)
  }
  return sent.length ? { ok: true, detail: `own bot: ${sent.join(", ")} with ${buttons.length} file button(s)` } : { ok: false, detail: "own bot: it admitted nobody yet" }
}

/** 914: the bound nudges due at one minute — ONE message per person each way: the own bot with a button per file, the main chat through
 *  the core's door with each file's full link. Each entry's run-log result.
 *  989-10 (node step 989-9): the core FIRST — it delivers the own-chat copy itself, a row per matter («✅ Выполнено», «💬 <title>») and
 *  the follow of the talk, because it alone sees the talk (G1: a copy this element sent was invisible to the follow and to «Выполнено»);
 *  an older core does not (no `own` in its answer) — then the own bot sends it with a button per file, as before. */
export async function nudgeTogether(list: CronSchedule[]): Promise<Map<string, Result>> {
  const sql = await executor()
  // 989-14 (Roma, 2026-12-19, Telegram 3013: «Неужели я буду разгребать этот хлам самостоятельно?»; 3017: «давай оставим хайку»): the
  // code's own CHECKS of the minute wake ONE run of the secretary instead of a pile of «Как продвигается…?»; a time the person named
  // comes as itself. No run (an older core, no executor) — the checks come as nudges, as before: never silence.
  const checks = list.filter((s) => isCheck(s))
  const named = list.filter((s) => !isCheck(s))
  const out = new Map<string, Result>()
  if (named.length) for (const [k, v] of await togetherAtMinute(sql, named, (through: { s: CronSchedule; file: Row }[]) => nudge(through))) out.set(k, v)
  if (checks.length) {
    for (const [k, v] of await togetherAtMinute(sql, checks, async (through: { s: CronSchedule; file: Row }[]) => {
      const review = await reviewChecks(sql, through).catch((e) => ({ ok: false, detail: `review failed: ${(e as Error).message}` }))
      return review.ok ? review : nudge(through)
    })) out.set(k, v)
  }
  return out
}

/** 989-14: the secretary's morning review — ONE run of this element's agent in its own session (the chat «review-<day>», a fresh one each
 *  day), on the policy's `review` model (Haiku): the matters' briefs as the clock wrote them, never pasted into the interactive agent. */
async function reviewChecks(sql: (text: string, params?: unknown[]) => Promise<Row[]>, through: { s: CronSchedule; file: Row }[]): Promise<Result> {
  const parts = []
  for (const t of through) parts.push({ file: t.file, s: t.s, brief: await alarmBrief(sql, { file: t.file, step: null }) })
  const day = new Date().toISOString().slice(0, 10)
  const route = reviewRoute()
  const r = await runMatter(sql, { chat: `review-${day}`, title: personLang() === "ru" ? "Утренний разбор" : "Morning review", text: reviewTask(parts, personLang()), why: "clock", model: route.model, effort: route.effort, kind: "review" })
  return r.ok ? { ok: true, detail: `the secretary's review ${r.started ? "started" : `queued (${r.queued})`} for ${through.length} check(s) on ${route.model}` } : { ok: false, detail: `the review did not start: ${r.reason}` }
}

/** 914: the nudges of one minute together — one message per person each way (989-10: the core first). */
async function nudge(through: { s: CronSchedule; file: Row }[]): Promise<Result> {
  const site = siteOf(process.env)
  const items = through.map(({ s, file }) => {
    const href = fileHref(file, lang())
    return { s, file, title: String(file.title), href, link: site ? `${site}${href}` : null }
  })
  const said = minuteText(items, personLang())
  // 1003: the minute was covered by a restart — one line above the matters, never one per matter
  const text = { main: lateWords(items[0].s, said.main, personLang()), own: lateWords(items[0].s, said.own, personLang()) }
  // Telegram 2109 stays true: one copy of a matter's nudge in this chat — `ownBot: false` for an older core, `own` for a new one
  const main = await noticeCore(text.main, { ownBot: false, own: { text: text.own, files: ownFiles(items, lang()) } })
  if (coreDelivered(main)) return { ok: true, detail: `${main.detail} · own bot by the core, ${Math.min(items.length, MINUTE_FILES_MAX)} file row(s)` }
  const buttons = items.slice(0, MINUTE_FILES_MAX).map((it) => ({ label: `💬 ${it.title}`, href: it.href }))
  const own = await nudgeOwnBot(text.own, buttons).catch(() => ({ ok: false, detail: "own bot failed" }))
  return { ok: main.ok || own.ok, detail: `${main.detail}${own.ok ? ` · ${own.detail}` : ""}` }
}

/** 1009: the calendar changed — today is counted again by the node's engine: each matter with a road learns its minute to set off, and one the person no
 *  longer makes is asked about once, in the element's own bot, with the hours that fit. → what was done, for the log; null — nothing new to count. */
export async function keepDayTrue(now: Date): Promise<string | null> {
  const dir = elementDir()
  if (!dayMoved(dir, now)) return null
  const sql = await executor()
  const r = await keepDay(sql, dir, { now })
  if (!r) return "the engine of the map is silent"
  let asked = 0
  for (const entry of r.late) {
    const said = await entrySaid(sql, dir, entry, { lang: personLang(), now: Math.floor(now.getTime() / 1000) })
    const file = readSchedule(dir).schedules.find((s: Row) => s.id === entry)?.thread
    if (!said?.alarm || !said.ask || !said.line || !file) continue
    for (const chat of botOf(process.env)?.allowed ?? []) if ((await sendDayAsk(sql, process.env, { chat, files: [file], ask: { id: said.ask, text: said.line, buttons: said.buttons } })).ok) asked += 1
  }
  return r.left || asked ? `${r.left} matter(s) learned when to set off${asked ? `, ${asked} question(s) asked` : ""}` : null
}

/** 914: the safety line — every file that is not closed and not quiet whose time is lost (its check fired with nothing newer, the
 *  computer slept through it, an entry removed by hand) gets its next check: the calendar first (read fresh and saved with no await
 *  between), the file second — only while it still holds what was read; a file that changed meanwhile keeps its own and the new entry
 *  leaves the plan. Returns the checks armed: [{ file, entry, why }]. */
export async function keepEveryTime(now: Date): Promise<{ file: Row; entry: Row; why: string | null }[]> {
  const sql = await executor()
  const dir = elementDir()
  const wants = await keepTimes(sql, readSchedule(dir), { now })
  if (!wants.length) return []
  const plan = readSchedule(dir)
  const armed = armChecks(plan, wants, { events: catalogOf(dir), now }, { drop: false })
  saveSchedule(dir, plan)
  const kept: { file: Row; entry: Row; why: string | null }[] = []
  const undo = new Set<string>()
  for (const a of armed) {
    try {
      const r = await setNext(sql, a.file.id, { step: a.file.next_step, entry: a.entry.id, holding: a.file.next_entry })
      if ("skipped" in r && r.skipped) undo.add(a.entry.id)
      else kept.push(a)
    } catch {
      undo.add(a.entry.id)
    }
  }
  if (undo.size) {
    const fresh = readSchedule(dir)
    fresh.schedules = fresh.schedules.filter((s: Row) => !undo.has(s.id))
    saveSchedule(dir, fresh)
  }
  return kept
}
