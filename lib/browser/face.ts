// What «Браузер» says about itself, turned into what a screen shows (core step 1012-2). Pure: the plate on the Mini App's home, «Работа в браузере»
// and «Сейчас нельзя» read the same words, so no two screens name one state differently.

import { theClock } from "@/lib/clock-window.mjs"
export const REASONS = ["forbidden", "chrome_closed", "away", "no_extension", "not_seen", "choose", "claude_limit"] as const
export type Reason = (typeof REASONS)[number]

/** The door's answer. `here` — is there an element that gives `browser-gate` on this node; without it neither the plate nor the branch shows anything. */
export type BrowserState = {
  here: boolean
  allowed?: boolean
  ready?: "yes" | "no" | "checking"
  reason?: string | null
  account?: string | null
  /** under which Claude account the browser is led, masked; `stale` — the account changed after the last check, `ready` is worth nothing until a new one */
  claude?: string | null
  stale?: boolean
  /** the browser and the account before the last change, until the person has read of it */
  was?: { browser?: { name?: string | null } | null; claude?: string | null; at?: number } | null
  /** when it was last really asked, unix seconds */
  checkedAt?: number | null
  jobsWaiting?: number
  browser?: { id?: string; name?: string | null } | null
  /** since when it stands as it does, unix seconds */
  since?: number | null
}

/** The exact reason of «no», or null: it works, or is being looked at. What is missing comes before the switch: with it off, the person moves it and
 *  needs to know why it came back. */
export function reasonOf(s: BrowserState): Reason | null {
  if (s.ready === "no") return REASONS.find((r) => r === s.reason) ?? "chrome_closed"
  return s.allowed ? null : "forbidden"
}

/** How long an answer of the browser is worth anything: older than that, whoever shows it asks again. */
export const FRESH_MS = 10 * 60_000
/** Allowed, and the last answer is old, was given under another Claude account, or is being worked out this minute. */
export function needsCheck(s: BrowserState | null, now = theClock().now()): boolean {
  if (!s?.here || !s.allowed) return false
  return s.stale === true || s.ready === "checking" || !s.checkedAt || now - s.checkedAt * 1000 > FRESH_MS
}

/** What the screen does about it: nothing · a check goes on · it was asked and nothing came. */
export type Look = "none" | "checking" | "silent"
/** The card of the home (Roma, 2026-12-26, Telegram 4868, 4873, 4888): `off` — turn it on; `checking` — a check goes on; `broken` — it does not answer, whether matters wait or not; `works` — white, and only by a fresh
 *  answer (✗ it stood white by a check two hours old); null — no such element on this node. */
export function cardOf(s: BrowserState | null, look: Look = "none"): "off" | "checking" | "broken" | "works" | null {
  if (!s?.here) return null
  if (!s.allowed) return "off"
  if (look === "checking") return "checking"
  if (look === "silent" || s.ready === "no") return "broken"
  return s.ready === "yes" && !s.stale ? "works" : "checking"
}
/** The reasons a step-by-step helper can cure from the phone; the others only pass. */
export const curable = (r: Reason | null) => r === "chrome_closed" || r === "no_extension" || r === "not_seen" || r === "choose"

/** The guide to a Google key (core step 1015): where the work in the person's Chrome stands. From `create` on nobody looks at the page. */
export type Guide = { state: "opening" | "sign_in" | "create" | "not_offered" | "trouble"; reason?: string | null }
