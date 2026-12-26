"use client"
// The browser side of the branch's one door (core step 1012-2): the state is asked, a press carries the launch Telegram signed for this very
// person — the core checks it and signs the press for «Браузер». Without that launch nothing moves: a command has none.
import { askDoor } from "@/lib/early-door.mjs"
import type { BrowserState, Guide } from "./face"

export const doorOf = (lang: string) => `/${lang}/browser/api/browser`
export type Pressed = { ok: boolean; error?: string; state?: BrowserState } & Record<string, unknown>

async function asked(lang: string, fresh: boolean): Promise<BrowserState | null> {
  try {
    const { body } = await askDoor<{ ok?: boolean; state?: BrowserState }>(doorOf(lang), { fresh })
    return body?.ok && body.state ? body.state : null
  } catch { return null }
}
/** A silence is asked once more: the first question after a restart comes before «Браузер» is awake (✗ 25 Dec 2026, live: 502, and no plate on that opening). */
export async function readBrowser(lang: string, fresh = false): Promise<BrowserState | null> {
  const first = await asked(lang, fresh)
  if (first) return first
  await new Promise((done) => setTimeout(done, 2000))
  return asked(lang, true)
}

/** A check of this minute, asked without a press: it never moves the switch and opens no tab; null — nothing came. */
export async function checkBrowser(lang: string): Promise<BrowserState | null> {
  try {
    const r = await fetch(doorOf(lang), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ do: "fresh" }) })
    const b = (await r.json().catch(() => null)) as { ok?: boolean; state?: BrowserState } | null
    return b?.ok && b.state ? b.state : null
  } catch { return null }
}

/** The bot's message about the browser brought the person here by its key: it goes from the chat. «Понятно» (`?heard=1`) is that alone — the app may close; its other keys (`?seen=1`) lead to work, and the page stays. → may it close */
export async function hearMessage(lang: string): Promise<boolean> {
  const q = new URLSearchParams(window.location.search), all = q.get("heard") === "1"
  if (!all && q.get("seen") !== "1") return false
  window.history.replaceState(null, "", window.location.pathname)
  await fetch(doorOf(lang), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ do: "heard", ...(all ? {} : { only: true }) }), signal: AbortSignal.timeout(8000) }).catch(() => null)
  return all
}

/** Where the guide to a Google key stands now; null — silent. */
export async function askGuide(lang: string): Promise<Guide | null> {
  try { const { body } = await askDoor<{ ok?: boolean } & Guide>(`${doorOf(lang)}?guide=1`, { fresh: true }); return body?.ok && body.state ? body : null } catch { return null }
}

export async function press(lang: string, body: Record<string, unknown>): Promise<Pressed> {
  let initData = ""
  try { initData = sessionStorage.getItem("tg-init") ?? "" } catch { /* no storage: the core refuses */ }
  try {
    const r = await fetch(doorOf(lang), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...body, initData }) })
    return ((await r.json().catch(() => null)) as Pressed | null) ?? { ok: false, error: "silent" }
  } catch { return { ok: false, error: "silent" } }
}
