// @api the node's browser for this element state journal and the person's own press
import { NextRequest, NextResponse } from "next/server"
import { coreUrl } from "@/lib/a2a/log"
import type { BrowserState } from "@/lib/browser/face"
import { neighbourFetch } from "@/lib/neighbour.mjs"
import { adminOfMiniApp, fromOwnPage } from "../../../tg/_libs/admin-only"

// «РАБОТА В БРАУЗЕРЕ» (core step 1012-2; Roma, 2026-12-25, Telegram 4664, 4667). The switch, the state and the journal live in the element that gives
// `browser-gate`; this door carries them to the screens of the Mini App and keeps no copy.
//   GET                          → { ok, state }     state.here = false: no such element on this node — no plate, no branch
//   GET ?journal=<n>&before=<n>  → { ok, lines }
//   POST { do: "on" | "off", initData } → { ok, state } | { ok: false, error, state }   not-ready · stale · not-owner · silent
// 🔒 A press goes on only with a signature of the core: the core checks the launch Telegram signed for this element's bot and that the person is the
// owner of the node, and signs ONE press (`/api/node/press`). An agent has no such launch. This element signs nothing itself.
export const dynamic = "force-dynamic"

const GATE = "provides:browser-gate"
const say = (body: object, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } })
const absent = (e: unknown) => /no element on this node gives/i.test(String((e as Error)?.message))

async function state(): Promise<BrowserState | null> {
  try {
    const r = await neighbourFetch(GATE, "/api/state", { signal: AbortSignal.timeout(1000) })
    return r.ok ? { here: true, ...((await r.json()) as Omit<BrowserState, "here">) } : null
  } catch (e) { return absent(e) ? { here: false } : null }
}

/** One press of the person, signed by the core; a word of refusal otherwise. */
async function signed(initData: string): Promise<{ token?: string; error?: string }> {
  const url = coreUrl(), key = process.env.SETTINGS_SECRET?.trim()
  if (!url || !key) return { error: "no-core" }
  try {
    const r = await fetch(`${url}/api/node/press`, { method: "POST", headers: { "x-node-key": key, "content-type": "application/json" }, body: JSON.stringify({ initData }), cache: "no-store", signal: AbortSignal.timeout(5000) })
    const b = (await r.json().catch(() => null)) as { ok?: boolean; token?: string; reason?: string } | null
    return b?.ok && b.token ? { token: b.token } : { error: b?.reason ?? `core-${r.status}` }
  } catch { return { error: "core-silent" } }
}

export async function GET(req: NextRequest) {
  const who = await adminOfMiniApp(req)
  if (who !== 200) return say({ ok: false }, who)
  const n = Number(req.nextUrl.searchParams.get("journal"))
  if (!n) { const s = await state(); return s ? say({ ok: true, state: s }) : say({ ok: false, error: "silent" }, 502) }
  const q = new URLSearchParams({ limit: String(Math.min(50, Math.max(1, Math.trunc(n)))) }), before = req.nextUrl.searchParams.get("before")
  if (before && /^\d{1,9}$/.test(before)) q.set("before", before)
  try {
    const r = await neighbourFetch(GATE, `/api/journal?${q}`, { signal: AbortSignal.timeout(4000) })
    const b = (await r.json().catch(() => null)) as { ok?: boolean; lines?: unknown[] } | null
    return b?.ok ? say({ ok: true, lines: b.lines ?? [] }) : say({ ok: false, error: "silent" }, 502)
  } catch { return say({ ok: false, error: "silent" }, 502) }
}

export async function POST(req: NextRequest) {
  const who = await adminOfMiniApp(req)
  if (who !== 200) return say({ ok: false }, who)
  if (!fromOwnPage(req)) return say({ ok: false, error: "not-here" }, 403)
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null
  if (b?.do !== "on" && b?.do !== "off") return say({ ok: false, error: "bad-body" }, 400)
  const s = await signed(typeof b.initData === "string" ? b.initData : "")
  if (!s.token) return say({ ok: false, error: s.error }, 403)
  return say({ ok: false, error: "TODO-contract" }, 501)
}
