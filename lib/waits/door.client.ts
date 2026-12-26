"use client"
// The browser side of the door `tg/api/waits` (core step 1015): asked by the home's card and by the feed. What was said last lives as long as the window, so the feed opens with the rows the card has just counted.
import { askDoor } from "@/lib/early-door.mjs"
import type { Waits } from "./face"

/** `silent` — the mail did not answer the last question: the letters are the ones of before. */
export type Heard = Waits & { silent: boolean }
let last: Heard | null = null
export const lastWaits = () => last

/** null — the door did not answer: what stands on the screen stands. */
export async function askWaits(lang: string, fresh = false): Promise<Heard | null> {
  try {
    const { ok, body } = await askDoor<Waits & { ok?: boolean }>(`/${lang}/tg/api/waits`, { fresh })
    if (!ok || !body?.ok || !Array.isArray(body.matters)) return null
    const { matters, letters, more } = body
    last = letters ? { matters, letters, more, silent: false } : { matters, letters: last?.letters ?? null, more: last?.more ?? 0, silent: true }
    return last
  } catch { return null }
}
