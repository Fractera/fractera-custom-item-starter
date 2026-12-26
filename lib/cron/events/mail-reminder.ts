import { neighbourFetch } from "../../neighbour.mjs"
import { sayAgain } from "../../mail/say.mjs"
import type { CronSchedule } from "../due"
import { personLang } from "../telegram"

// THE EVENT «A LETTER ONCE MORE» (core step 1015, part 2; the agreed screen 21): the person pressed «Напомнить вечером» under an urgent letter. At its minute the mail is asked whether that letter still waits — answered from
// Gmail, marked or gone, nobody is reminded of it; the mail silent — the letter is said again from what was kept of it: a word too many is better than a site that was switched off. No model.

type Row = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any
const WAITS = new Set(["wait_me", "act"])

/** The letter as it stands now; null — it is not in the box any more; undefined — the mail does not answer. */
async function now(id: string): Promise<Row | null | undefined> {
  try {
    const r = await neighbourFetch("provides:mailbox", `/api/mail-threads?${new URLSearchParams({ ids: id, lang: personLang() })}`, { signal: AbortSignal.timeout(15_000) })
    const b = (await r.json().catch(() => null)) as { ok?: boolean; list?: Row[] } | null
    return b?.ok && Array.isArray(b.list) ? b.list.find((c) => c.id === id) ?? null : undefined
  } catch { return undefined }
}

export default async function mailReminder(s: CronSchedule): Promise<{ ok: boolean; detail: string }> {
  if (!s.letter) return { ok: false, detail: "the entry names no letter" }
  const card = await now(s.letter)
  if (card === null) return { ok: true, detail: "the letter is gone: nothing said" }
  if (card && !WAITS.has(String(card.state))) return { ok: true, detail: "the letter was dealt with: nothing said" }
  const { db } = await import("@/lib/db")
  const sql = async (text: string, params: unknown[] = []): Promise<Row[]> => (/^\s*(select|with|pragma)\b/i.test(text) ? ((await db.prepare(text).all(...params)) as Row[]) : (await db.prepare(text).run(...params), []))
  const r = await sayAgain({ sql, env: process.env }, s.letter, card ?? null)
  return "silent" in r ? { ok: false, detail: String(r.silent) } : { ok: r.said === true, detail: r.said ? "said again" : `not said: ${"why" in r ? r.why : ""}` }
}
