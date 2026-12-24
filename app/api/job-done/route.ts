// @api hear from an instrument that the job it carried ended
import { NextRequest, NextResponse } from "next/server"
import { needNodeKey, nodeCaller, NO_STORE } from "@/lib/node-key"
import { elementDirOf } from "@/lib/cron/pen.mjs"
import { db } from "@/lib/db"
import { lookNow } from "@/lib/engine/hand.mjs"
import { handle } from "./job-done.mjs"

// DOOR job-done — made by `npm run door:add` (node step 548-16). The other elements of the node call it on the machine's loopback
// (http://127.0.0.1:<port>/api/job-done) with the header X-Node-Key — their code through `neighbourFetch` (lib/neighbour.mjs); the gate
// of proxy.ts lets the loopback through, the key decides here and names the caller (818-7). The work is `handle()` in ./job-done.mjs —
// this file only checks the key and turns JSON in and out.
export const dynamic = "force-dynamic"

export async function POST(req: NextRequest) {
  const caller = nodeCaller(req.headers.get("x-node-key"))
  if (!caller) return needNodeKey()
  let input: unknown
  try { input = await req.json() } catch {
    return NextResponse.json({ error: "bad_request", reason: "the body must be JSON" }, { status: 400, headers: NO_STORE })
  }
  const sql = async (text: string, params: unknown[] = []): Promise<Record<string, unknown>[]> =>
    /^\s*(select|with|pragma)\b/i.test(text) ? ((await db.prepare(text).all(...params)) as Record<string, unknown>[]) : (await db.prepare(text).run(...params), [])
  const { status, body } = await handle(input, caller, { look: (key: string) => lookNow(sql, elementDirOf(), key) })
  return NextResponse.json(body, { status, headers: NO_STORE })
}
