// @api the Mini App turns the person's recorded voice into text
import { NextRequest, NextResponse } from "next/server"
import { coreUrlOf } from "@/lib/neighbour.mjs"
import { ownId } from "@/lib/own-id"
import { adminOfMiniApp } from "../../_libs/admin-only"

// 968-B3 (Roma 1265: «микрофон для голосового ввода»): the microphone of a matter's field — the voice-input tool records on the phone
// and sends the sound here; the core transcribes it with the node's OpenAI key on this element's account (its own key names it), exactly
// as the terminal's paste window does (`/api/agent-kit/core/api/transcribe`). Locked like every Mini App door; nothing is kept here.
export const dynamic = "force-dynamic"
export const runtime = "nodejs"
const NO_STORE = { "Cache-Control": "no-store" }
const MAX_BYTES = 25 * 1024 * 1024

export async function POST(req: NextRequest) {
  const who = await adminOfMiniApp(req)
  if (who !== 200) return NextResponse.json({ ok: false }, { status: who, headers: NO_STORE })
  const id = ownId(), core = coreUrlOf(), key = (process.env.SETTINGS_SECRET ?? "").trim()
  if (!id || !core || !key) return NextResponse.json({ ok: false, reason: "not-on-a-node" }, { status: 503, headers: NO_STORE })
  const body = await req.arrayBuffer()
  if (!body.byteLength || body.byteLength > MAX_BYTES) return NextResponse.json({ ok: false, reason: "empty-or-too-long" }, { status: 400, headers: NO_STORE })
  const type = req.headers.get("content-type")
  try {
    const r = await fetch(`${core}/api/transcribe?item=${encodeURIComponent(id)}`, {
      method: "POST", headers: { "X-Node-Key": key, ...(type ? { "Content-Type": type } : {}) }, body, signal: AbortSignal.timeout(60_000),
    })
    return new NextResponse(await r.text(), { status: r.status, headers: { ...NO_STORE, "Content-Type": r.headers.get("content-type") ?? "application/json" } })
  } catch {
    return NextResponse.json({ ok: false, reason: "core-silent" }, { status: 502, headers: NO_STORE })
  }
}
