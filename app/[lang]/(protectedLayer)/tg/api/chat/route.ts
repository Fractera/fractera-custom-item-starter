// @api the Mini App reads and writes the conversation of a matter
import { NextRequest, NextResponse } from "next/server"
import { chatSql } from "@/lib/chat/server"
import { inputOf, pageOf, stateOf } from "@/lib/chat/doors.mjs"
import { adminOfMiniApp, adminSessionOfMiniApp } from "../../_libs/admin-only"

// 968-A3: the Mini App's matter chat — GET a page (`?chat=<id>&around=<message>…`), POST the person's words (`?chat=<id>`, body
// `{ text, branch?, replyTo? }`, or 968-D2's `{ state, branch, reason? }`; `?tiles=1&parent=` — the branches of a level). Locked like every Mini App door: the architect and this element's own admin; the author is the session's.
export const dynamic = "force-dynamic"
const NO_STORE = { "Cache-Control": "no-store" }

export async function GET(req: NextRequest) {
  const who = await adminOfMiniApp(req)
  if (who !== 200) return NextResponse.json({ ok: false }, { status: who, headers: NO_STORE })
  const { status, body } = await pageOf(chatSql, Object.fromEntries(req.nextUrl.searchParams))
  return NextResponse.json(body, { status, headers: NO_STORE })
}

export async function POST(req: NextRequest) {
  const { status: who, session } = await adminSessionOfMiniApp(req)
  if (who !== 200 || !session) return NextResponse.json({ ok: false }, { status: who, headers: NO_STORE })
  const input = (await req.json().catch(() => null)) as { text?: unknown; branch?: unknown; replyTo?: unknown; state?: unknown; reason?: unknown } | null
  const chat = req.nextUrl.searchParams.get("chat") ?? ""
  // 968-D2: `{ state, branch, reason? }` — the person closes or reopens a branch; otherwise their words
  const { status, body } = input && "state" in input ? await stateOf(chatSql, chat, input, session.userId) : await inputOf(chatSql, chat, input, session.userId)
  return NextResponse.json(body, { status, headers: NO_STORE })
}
