import type { NextRequest } from "next/server"
import { readTicket, ticketOfCookie } from "@/lib/auth/telegram-ticket.mjs"
import { allowed } from "@/lib/cron/telegram"

/** WHO LOOKS (core step 996-2; Roma, 2026-12-22, Telegram 3741–3746: a place is seen by its own person). `who` — the Telegram id of the ticket
 *  this Mini App was opened with; without one (the node's panel in a browser) — the only person of this element's bot, else nobody.
 *  `alone` — the bot knows one person at most: every place and point of this element is theirs. */
export function personOf(req: NextRequest): { who: string | null; alone: boolean } {
  const people = allowed()
  const alone = people.length < 2
  const who = readTicket(ticketOfCookie(req.headers.get("cookie")), (process.env.SETTINGS_SECRET ?? "").trim())
  return { who: who ?? (alone ? people[0] ?? null : null), alone }
}
