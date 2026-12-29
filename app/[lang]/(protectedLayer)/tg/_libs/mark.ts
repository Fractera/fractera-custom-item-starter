import "server-only"
import { trailAt } from "@/lib/clock-confirm.mjs"
import { markOf } from "@/lib/cron/mark.mjs"

/** By whose clock an entry lives, for the screens of this branch (core step 1036-5): asked once for a reading, then of every entry → its words, or null. */
export function marker(lang: string) {
  const trail = trailAt(process.env.SERVICE_DATA_DIR)
  return (s: Record<string, unknown>): string | null => markOf(s, { lang, trail })?.text ?? null
}
