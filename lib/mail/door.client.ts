"use client"
// The browser side of the branch's doors (core step 1015, part 1): the state of the box, the letters of a day, the topics, the closed senders — asked; a press of the person — sent. A silence is asked once
// more, as the browser's branch does: the first question after a restart may come before «Почта» is awake.
import { askDoor } from "@/lib/early-door.mjs"
import type { MailState } from "./face"

export const mailDoor = (lang: string) => `/${lang}/mail/api/mail`
type Said = { ok?: boolean; error?: string } & Record<string, unknown>

async function once<T>(url: string, fresh: boolean): Promise<(T & Said) | null> {
  try { const { body } = await askDoor<T & Said>(url, { fresh }); return body?.ok ? body : null } catch { return null }
}
/** One question to the mail; `q` — what of it (`day=…`, `topics=1`, `list=1&topic=…`, `closed=1`, `letter=…`); none — the state of the box. */
export async function askMail<T>(lang: string, q = "", { fresh = false } = {}): Promise<(T & Said) | null> {
  const url = `${mailDoor(lang)}${q ? `?${q}` : ""}`, first = await once<T>(url, fresh)
  if (first) return first
  await new Promise((done) => setTimeout(done, 1500))
  return once<T>(url, true)
}
export const readMail = (lang: string, fresh = false) => askMail<MailState>(lang, "", { fresh })

/** A press of the person. The answer comes as it is: `ok`, a refusal with its words (`why`), or `silent`. */
export type Answered<T> = Partial<T> & { ok: boolean; error?: string; why?: string }
export async function actMail<T = object>(lang: string, body: Record<string, unknown>): Promise<Answered<T>> {
  const silent = { ok: false, error: "silent" } as Answered<T>
  try {
    const r = await fetch(mailDoor(lang), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
    return ((await r.json().catch(() => null)) as Answered<T> | null) ?? silent
  } catch { return silent }
}
/** The launch Telegram signed for this person — the core's secure window opens only with it. */
export const launchData = () => { try { return sessionStorage.getItem("tg-init") ?? "" } catch { return "" } }
