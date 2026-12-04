import { alarmBrief, atMinute, fileHref } from "../../projects/clock.mjs"
import { botOf, sendWithButtons, siteOf } from "../../projects/telegram.mjs"
import type { CronSchedule } from "../due"

// THE MINUTE OF AN ENTRY THAT NAMES A FILE (node step 912-5; Roma, Telegram 3570: «через четыре часа агент автоматически напоминает
// предоставляет также ссылку на артефакт»; 3602: «крон первичным а про активность вторично»). The runner hands every entry with `thread`
// here instead of calling its handler straight: the gate (a file done or cancelled, a step done, a file's old next step → it does not
// fire), the handler with the file (a nudge carries the file's button and link, an alarm the file's brief), then the timeline — one
// reminder beside its step and the step «в процессе» — only when the handler reached someone. The rules live in
// `lib/projects/clock.mjs` (its samples prove them); this file is the server's executor and the own bot's sender.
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

/** The whole minute of a bound entry: the run log's { ok, detail }. */
export async function runBound(s: CronSchedule, handler: (s: CronSchedule, bound: Bound) => Promise<Result>): Promise<Result> {
  const sql = await executor()
  return atMinute(sql, s, async (g: { file: Row; step: Row | null }) => {
    const href = fileHref(g.file, lang())
    const site = siteOf(process.env)
    const brief = s.event === "agent-task" ? await alarmBrief(sql, g) : null
    return handler(s, { title: String(g.file.title), href, link: site ? `${site}${href}` : null, brief })
  })
}

/** The nudge in the element's own bot: the words with one `web_app` button into the file (912-4's sender) — to every id it admitted. */
export async function nudgeOwnBot(words: string, bound: Bound): Promise<Result> {
  const bot = botOf(process.env)
  if (!bot) return { ok: false, detail: "telegram bot not connected" }
  const sent: string[] = []
  for (const chat of bot.allowed) {
    const r = await sendWithButtons(process.env, { chat, text: words, buttons: [{ label: `💬 ${bound.title}`, href: bound.href }] })
    if (!r.ok) return { ok: sent.length > 0, detail: `own bot: ${r.detail}` }
    sent.push(r.detail)
  }
  return sent.length ? { ok: true, detail: `own bot: ${sent.join(", ")} with the file's button` } : { ok: false, detail: "own bot: it admitted nobody yet" }
}
