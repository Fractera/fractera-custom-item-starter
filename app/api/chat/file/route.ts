// @api one file of this element's conversation for the node's core
import { NextRequest } from "next/server"
import { needNodeKey, nodeOnly } from "@/lib/node-key"
import { chatFileResponse } from "@/lib/chat/server"

// 968-A3: the file of a chat's part (`?message=<id>&idx=<n>`) for the core's Pult, by this element's own key only.
export const dynamic = "force-dynamic"

export async function GET(req: NextRequest) {
  if (!nodeOnly(req.headers.get("x-node-key"))) return needNodeKey()
  return chatFileResponse(req.nextUrl.searchParams, req.headers.get("range"))
}
