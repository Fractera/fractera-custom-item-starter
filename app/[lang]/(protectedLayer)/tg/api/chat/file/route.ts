// @api the Mini App shows one file of a matter's conversation
import { NextRequest, NextResponse } from "next/server"
import { chatFileResponse } from "@/lib/chat/server"
import { adminOfMiniApp } from "../../../_libs/admin-only"

// 968-A3: a photo, video, voice or PDF of a matter's chat (`?message=<id>&idx=<n>`) — only to the architect and this element's admin.
export const dynamic = "force-dynamic"

export async function GET(req: NextRequest) {
  const who = await adminOfMiniApp(req)
  if (who !== 200) return new NextResponse(null, { status: who, headers: { "Cache-Control": "no-store" } })
  return chatFileResponse(req.nextUrl.searchParams, req.headers.get("range"))
}
