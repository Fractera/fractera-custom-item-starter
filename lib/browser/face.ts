// What «Браузер» says about itself, turned into what a screen shows (core step 1012-2). Pure: the plate on the Mini App's home, «Работа в браузере»
// and «Сейчас нельзя» read the same words, so no two screens name one state differently.

export const REASONS = ["forbidden", "chrome_closed", "away", "no_extension", "not_seen", "claude_limit"] as const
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

/** It works since today: the plate that asked for the press leaves one thin line in its place, the way to its screens (✗ 2026-12-26, Roma, Telegram 4793: «Я нажал включить и всё исчезло … где вообще управление браузером»).
 *  It stands till the end of that day, opened or not; then the home is quiet again (screen 27) and its row stays in «Настройки». → the moment (ms), or null */
export function worksSinceToday(s: BrowserState | null, now = new Date()): number | null {
  if (!s?.here || !s.allowed || s.ready !== "yes" || !s.since) return null
  return new Date(s.since * 1000).toDateString() === now.toDateString() ? s.since * 1000 : null
}

/** What stands under «Сегодня»: `off` — screen 26, `broken` — screen 25 (only while matters wait for it), null — screen 27, all is well. */
export function plateOf(s: BrowserState | null): "off" | "broken" | null {
  if (!s?.here) return null
  if (!s.allowed) return "off"
  return s.ready === "no" && (s.jobsWaiting ?? 0) > 0 ? "broken" : null
}

/** The guide to a Google key (core step 1015): where the work in the person's Chrome stands. From `create` on nobody looks at the page. */
export type Guide = { state: "opening" | "sign_in" | "create" | "not_offered" | "trouble"; reason?: string | null }
