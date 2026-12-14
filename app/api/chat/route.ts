// @api one page of this element's conversation for the node's core
import { NextRequest, NextResponse } from "next/server"
import { needNodeKey, nodeOnly, NO_STORE } from "@/lib/node-key"
import { chatSql } from "@/lib/chat/server"
import { pageOf } from "@/lib/chat/doors.mjs"

// 968-A3: the core (this element's own key — never a neighbour's pair key: a person's talk is no neighbour's business) reads a page of
// a chat for the Pult's feed, or asks which chat a Telegram message became. The work is `pageOf` in lib/chat/doors.mjs.
export const dynamic = "force-dynamic"

export async function GET(req: NextRequest) {
  if (!nodeOnly(req.headers.get("x-node-key"))) return needNodeKey()
  const { status, body } = await pageOf(chatSql, Object.fromEntries(req.nextUrl.searchParams))
  return NextResponse.json(body, { status, headers: NO_STORE })
}
