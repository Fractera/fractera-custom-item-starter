// @api Marks a matter reminder done, or says which reminders are settled
import { NextRequest, NextResponse } from "next/server"
import { needNodeKey, nodeCaller, NO_STORE } from "@/lib/node-key"
import { elementDirOf } from "@/lib/cron/pen.mjs"
import { personLang } from "@/lib/cron/telegram"
import { db } from "@/lib/db"
import { handle } from "./reminder-done.mjs"

// DOOR reminder-done — made by `npm run door:add` (node step 548-16). The other elements of the node call it on the machine's loopback
// (http://127.0.0.1:<port>/api/reminder-done) with the header X-Node-Key — their code through `neighbourFetch` (lib/neighbour.mjs); the gate
// of proxy.ts lets the loopback through, the key decides here and names the caller (818-7). The work is `handle()` in ./reminder-done.mjs —
// this file only checks the key and turns JSON in and out.
export const dynamic = "force-dynamic"

export async function POST(req: NextRequest) {
  const caller = nodeCaller(req.headers.get("x-node-key"))
  if (!caller) return needNodeKey()
  let input: unknown
  try { input = await req.json() } catch {
    return NextResponse.json({ error: "bad_request", reason: "the body must be JSON" }, { status: 400, headers: NO_STORE })
  }
  // 989-11: the tables and the calendar of this element — the rule (lib/projects/reminder-done.mjs) is pure over them
  const sql = async (text: string, params: unknown[] = []): Promise<Record<string, unknown>[]> =>
    /^\s*(select|with|pragma)\b/i.test(text) ? ((await db.prepare(text).all(...params)) as Record<string, unknown>[]) : (await db.prepare(text).run(...params), [])
  const { status, body } = await handle(input, caller, { sql, dir: elementDirOf(), lang: personLang() })
  return NextResponse.json(body, { status, headers: NO_STORE })
}
