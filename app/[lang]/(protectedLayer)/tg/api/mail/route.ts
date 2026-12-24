// @api the mailbox this element writes from: its state, its address, the way to the secure password form
import { NextRequest, NextResponse } from "next/server"
import { coreUrl } from "@/lib/a2a/log"
import { turnNow } from "@/lib/cron/events/thread-bound"
import { elementDirOf } from "@/lib/cron/pen.mjs"
import { personLang } from "@/lib/cron/telegram"
import { boxCame } from "@/lib/engine/loop.mjs"
import { neighbourFetch } from "@/lib/neighbour.mjs"
import { adminOfMiniApp, fromOwnPage } from "../../_libs/admin-only"
import { sql } from "../../_libs/day"

// «ПОЧТА» (core step 1011-7; Roma, 2026-12-24, Telegram 4167, 4337). The box lives in the node's mail element, found by what it gives (`provides:mail`); this door carries the words between it and the screen.
//   GET                                               → { ok, state, box?, why? }   state: live · absent (no mail on this node) · none (no box named) · password · refused · unreachable · silent
//   POST { do: "name", address, name?, moves?, imap?, smtp? }   → the same; `servers` — the domain does not say where its mail lives, the person names both servers
//   POST { do: "password" }                           → { ok, url }   a one-time address of the core's secure form; 🔒 the password never comes through this element
// A box that answers wakes the letters that only waited for it. No model, no timer; admin only, never cached.
export const dynamic = "force-dynamic"

const say = (body: object, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } })
type Server = { host: string; port: number }
type Box = { address: string; name: string | null; moves: boolean; app: "google" | "apple" | null; personal: boolean }
const STATES: Record<string, string> = { no_box: "none", no_caller_key: "password", box_refused: "refused", box_unreachable: "unreachable", servers_unknown: "servers", bad_servers: "servers", bad_address: "address" }

async function mail(method: "GET" | "POST", body?: object) {
  try {
    const r = await neighbourFetch("provides:mail", `/api/mailbox?lang=${personLang()}`, { method, ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(40_000) })
    const b = (await r.json().catch(() => null)) as { ok?: boolean; error?: string; reason?: string; box?: Box } | null
    if (b?.ok) {
      const woken = await boxCame(sql, elementDirOf(), { lang: personLang() })
      if (woken) turnNow()
      return { ok: true, state: "live", box: b.box }
    }
    const state = STATES[b?.error ?? ""] ?? "silent"
    return { ok: true, state, ...(b?.box ? { box: b.box } : {}), ...(["refused", "unreachable"].includes(state) && b?.reason ? { why: b.reason } : {}) }
  } catch (e) {
    return { ok: true, state: /no element on this node gives/i.test(String((e as Error)?.message)) ? "absent" : "silent" }
  }
}

const serverOf = (v: unknown): Server | null => { const s = v as Partial<Server> | null; return s && typeof s.host === "string" && s.host.trim() && s.host.length < 254 && Number.isInteger(s.port) ? { host: s.host.trim(), port: s.port as number } : null }

export async function GET(req: NextRequest) {
  const who = await adminOfMiniApp(req)
  return who === 200 ? say(await mail("GET")) : say({ ok: false }, who)
}

export async function POST(req: NextRequest) {
  const who = await adminOfMiniApp(req)
  if (who !== 200) return say({ ok: false }, who)
  if (!fromOwnPage(req)) return say({ ok: false, error: "not-here" }, 403)
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null
  if (b?.do === "name" && typeof b.address === "string" && b.address.length < 255) {
    const imap = serverOf(b.imap), smtp = serverOf(b.smtp)
    return say(await mail("POST", { address: b.address, ...(typeof b.name === "string" && b.name.trim() ? { name: b.name.slice(0, 80) } : {}), ...(typeof b.moves === "boolean" ? { moves: b.moves } : {}), ...(imap && smtp ? { imap, smtp } : {}) }))
  }
  if (b?.do === "password") {
    const url = coreUrl(), key = process.env.SETTINGS_SECRET?.trim()
    if (!url || !key) return say({ ok: false, error: "no-core" }, 503)
    try {
      const r = await fetch(`${url}/api/node/my-keys`, { method: "POST", headers: { "x-node-key": key, "content-type": "application/json" }, body: JSON.stringify({ name: "MAIL_PASSWORD", gives: "mail", link: b.link === true, lang: personLang() === "ru" ? "ru" : "en" }), cache: "no-store", signal: AbortSignal.timeout(10_000) })
      const c = (await r.json().catch(() => null)) as { ok?: boolean; url?: string; reason?: string } | null
      return c?.ok && c.url ? say({ ok: true, url: c.url }) : say({ ok: false, error: c?.reason ?? `core-${r.status}` }, 502)
    } catch { return say({ ok: false, error: "core-silent" }, 502) }
  }
  return say({ ok: false, error: "bad-body" }, 400)
}
