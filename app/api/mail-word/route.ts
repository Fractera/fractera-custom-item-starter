// @api hears from the mail what is to be said to the person
import { NextRequest, NextResponse } from "next/server"
import { chatSql } from "@/lib/chat/server"
import { hearWord } from "@/lib/mail/say.mjs"
import { neighbourDoor } from "@/lib/neighbour.mjs"
import { needNodeKey, nodeCaller, NO_STORE } from "@/lib/node-key"
import { handle } from "./mail-word.mjs"

// DOOR mail-word — made by `npm run door:add` (node step 548-16). The other elements of the node call it on the machine's loopback
// (http://127.0.0.1:<port>/api/mail-word) with the header X-Node-Key — their code through `neighbourFetch` (lib/neighbour.mjs); the gate
// of proxy.ts lets the loopback through, the key decides here and names the caller (818-7). The work is `handle()` in ./mail-word.mjs —
// this file only checks the key, asks the core which element is the mail, and turns JSON in and out.
export const dynamic = "force-dynamic"

export async function POST(req: NextRequest) {
  const caller = nodeCaller(req.headers.get("x-node-key"))
  if (!caller) return needNodeKey()
  let input: unknown
  try { input = await req.json() } catch {
    return NextResponse.json({ error: "bad_request", reason: "the body must be JSON" }, { status: 400, headers: NO_STORE })
  }
  const { status, body } = await handle(input, caller, {
    mail: () => neighbourDoor("provides:mailbox").then((d) => d.id, () => null),
    say: (word: object) => hearWord({ sql: chatSql, env: process.env }, word),
  })
  return NextResponse.json(body, { status, headers: NO_STORE })
}
