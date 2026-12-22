// @api a piece of the street map of a loaded area for the phone — style, tile, letters, signs
import { NextRequest, NextResponse } from "next/server"
import { askPicture } from "@/lib/maps/engine.mjs"
import { adminOfMiniApp } from "../../../../_libs/admin-only"

// THE MAP'S PICTURE, PIECE BY PIECE (core step 996, part 1). The phone draws the map from this address alone: the pieces come from the node's
// engine on this computer (lib/maps/engine.mjs), never from the internet. Behind the Mini App's lock like every door of it — what the person
// looks at on a map is theirs. A place nobody loaded — the engine's own 404, and the map stays empty there.
export const dynamic = "force-dynamic"

export async function GET(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const who = await adminOfMiniApp(req)
  if (who !== 200) return NextResponse.json({ ok: false }, { status: who, headers: { "Cache-Control": "no-store" } })
  const { path } = await ctx.params
  const { status, headers, body } = await askPicture(path.join("/"), { search: req.nextUrl.search, range: req.headers.get("range") })
  return new NextResponse(body, { status, headers })
}
