// What this element asks of the one that gives `browser-gate`, without a press (core steps 1012-2, 1015): the state, a check of this minute, «it was read». One file for the door of the branch and for the word of the core.
import type { BrowserState } from "./face"
import { neighbourFetch } from "@/lib/neighbour.mjs"

export const GATE = "provides:browser-gate"
const absent = (e: unknown) => /no element on this node gives/i.test(String((e as Error)?.message))

/** null — silent; `here: false` — no such element on this node. */
export async function browserState(): Promise<BrowserState | null> {
  try {
    const r = await neighbourFetch(GATE, "/api/state", { signal: AbortSignal.timeout(4000) })
    return r.ok ? { here: true, ...((await r.json()) as Omit<BrowserState, "here">) } : null
  } catch (e) { return absent(e) ? { here: false } : null }
}

/** A real question to the person's browser: a run of a model in «Браузер», one at a time and one a minute by its own rule. It moves no switch and opens no tab. `seen` — the word about another browser was read, nothing is run. */
export async function browserCheck(seen = false): Promise<BrowserState | null> {
  try {
    const r = await neighbourFetch(GATE, "/api/check", { method: "POST", body: JSON.stringify(seen ? { seen: true } : {}), signal: AbortSignal.timeout(75_000) })
    const b = (await r.json().catch(() => null)) as { ok?: boolean; state?: Omit<BrowserState, "here"> } | null
    return b?.ok && b.state ? { here: true, ...b.state } : null
  } catch { return null }
}

/** The doors as `moved.mjs` takes them. */
export const browserDoors = { env: process.env as Record<string, string | undefined>, state: browserState, check: () => browserCheck(), seen: () => browserCheck(true) }
