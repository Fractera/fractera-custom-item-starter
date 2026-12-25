"use client"
// The browser side of the branch's one door (core step 1012-2): the state is asked, a press carries the launch Telegram signed for this very
// person — the core checks it and signs the press for «Браузер». Without that launch nothing moves: a command has none.
import { askDoor } from "@/lib/early-door.mjs"
import type { BrowserState } from "./face"

export const doorOf = (lang: string) => `/${lang}/browser/api/browser`
export type Pressed = { ok: boolean; error?: string; state?: BrowserState } & Record<string, unknown>

export async function readBrowser(lang: string, fresh = false): Promise<BrowserState | null> {
  try {
    const { body } = await askDoor<{ ok?: boolean; state?: BrowserState }>(doorOf(lang), { fresh })
    return body?.ok && body.state ? body.state : null
  } catch { return null }
}

export async function press(lang: string, body: Record<string, unknown>): Promise<Pressed> {
  let initData = ""
  try { initData = sessionStorage.getItem("tg-init") ?? "" } catch { /* no storage: the core refuses */ }
  try {
    const r = await fetch(doorOf(lang), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...body, initData }) })
    return ((await r.json().catch(() => null)) as Pressed | null) ?? { ok: false, error: "silent" }
  } catch { return { ok: false, error: "silent" } }
}
