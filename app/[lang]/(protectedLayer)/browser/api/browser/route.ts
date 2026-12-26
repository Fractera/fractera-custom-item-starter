// @api the node's browser for this element state journal and the person's own press
import { NextRequest, NextResponse } from "next/server"
import { checkInit } from "@/lib/auth/telegram-ticket.mjs"
import type { BrowserState } from "@/lib/browser/face"
import { allowed, token } from "@/lib/cron/telegram"
import { coreUrlOf, neighbourFetch } from "@/lib/neighbour.mjs"
import { sendWithButtons } from "@/lib/projects/telegram.mjs"
import { adminOfMiniApp, fromOwnPage } from "../../../tg/_libs/admin-only"

// «РАБОТА В БРАУЗЕРЕ» (core step 1012-2; Roma, 2026-12-25, Telegram 4664, 4667). The switch, the state and the journal live in the element that gives
// `browser-gate`; this door carries them to the screens of the Mini App and keeps no copy.
//   GET                          → { ok, state }     state.here = false: no such element on this node — no plate, no branch
//   GET ?journal=<n>&before=<n>  → { ok, lines }
//   GET ?step=now|profile        → the helper's step (`step`, `marks`, `draw`, `state`, `browsers`), the contract is «Браузер»'s GET /api/contract
//   POST { do: "on" | "off", initData } → { ok, state } | { ok: false, error, state }   not_ready · stale · not-owner · silent
//   POST { do: "check" | "probe" | "browser" | "ask", …, initData } → the helper's answer as it is
//   POST { do: "fresh" } → { ok, state }              a check of this minute, no press: it moves nothing and opens no tab (core step 1015, Roma 4868, 4873)
//   GET ?guide=1                 → { ok, state }     where the guide to a Google key stands
//   POST { do: "guide", what, go?, initData } → { ok, state }   Google's page of app passwords opens in the person's Chrome, the name is typed; the key is made by the person and seen by nobody (core step 1015)
//   POST { do: "link", initData } → { ok }   this element's bot writes to the person: the helper opens in Telegram on the computer
// 🔒 A press goes on only with a signature of the core: the core checks the launch Telegram signed for this element's bot and that the person is the
// owner of the node, and signs ONE press (`/api/node/press`). An agent has no such launch. This element signs nothing itself.
export const dynamic = "force-dynamic"

const GATE = "provides:browser-gate"
const say = (body: object, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } })
const absent = (e: unknown) => /no element on this node gives/i.test(String((e as Error)?.message))

async function state(): Promise<BrowserState | null> {
  try {
    const r = await neighbourFetch(GATE, "/api/state", { signal: AbortSignal.timeout(4000) })
    return r.ok ? { here: true, ...((await r.json()) as Omit<BrowserState, "here">) } : null
  } catch (e) { return absent(e) ? { here: false } : null }
}

/** One press of the person, signed by the core; a word of refusal otherwise. */
async function signed(initData: string): Promise<{ token?: string; error?: string }> {
  const url = coreUrlOf(), key = process.env.SETTINGS_SECRET?.trim()
  if (!url || !key) return { error: "no-core" }
  try {
    const r = await fetch(`${url}/api/node/press`, { method: "POST", headers: { "x-node-key": key, "content-type": "application/json" }, body: JSON.stringify({ initData }), cache: "no-store", signal: AbortSignal.timeout(5000) })
    const b = (await r.json().catch(() => null)) as { ok?: boolean; token?: string; reason?: string } | null
    return b?.ok && b.token ? { token: b.token } : { error: b?.reason ?? `core-${r.status}` }
  } catch { return { error: "core-silent" } }
}

/** The step of the helper that holds now — worked out by «Браузер» every time, nothing passed is kept. */
async function helper(profile: boolean): Promise<Said & { rev?: number }> {
  try {
    const r = await neighbourFetch(GATE, `/api/connect${profile ? "?profile=1" : ""}`, { signal: AbortSignal.timeout(8000) })
    return ((await r.json().catch(() => null)) as Said | null) ?? { ok: false, error: "silent" }
  } catch { return { ok: false, error: "silent" } }
}

export async function GET(req: NextRequest) {
  const who = await adminOfMiniApp(req)
  if (who !== 200) return say({ ok: false }, who)
  const step = req.nextUrl.searchParams.get("step")
  if (step !== null) { const h = await helper(step === "profile"); return say(h, h.ok ? 200 : 502) }
  if (req.nextUrl.searchParams.get("guide")) {
    try { const r = await neighbourFetch(GATE, "/api/guide", { signal: AbortSignal.timeout(8000) }), g = (await r.json().catch(() => null)) as Said | null; return g?.ok ? say(g) : say({ ok: false, error: g?.error ?? "silent" }, 502) } catch { return say({ ok: false, error: "silent" }, 502) }
  }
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

/** Which acts of the person go where; the answer's deadline is the contract's own (`press.means`). */
const HELPS = new Set(["check", "probe", "ask", "browser"])
const LANGS = new Set(["ru", "en"])
type Said = { ok?: boolean; error?: string; state?: Omit<BrowserState, "here"> } & Record<string, unknown>

async function pressed(path: string, body: object, token: string, ms: number): Promise<{ status: number; body: Said }> {
  try {
    const r = await neighbourFetch(GATE, path, { method: "POST", headers: { "X-Owner-Press": token }, body: JSON.stringify(body), signal: AbortSignal.timeout(ms) })
    return { status: r.status, body: ((await r.json().catch(() => null)) as Said | null) ?? { ok: false, error: "silent" } }
  } catch { return { status: 502, body: { ok: false, error: "silent" } } }
}

/** A real question to the person's browser: a run of a model in «Браузер», one at a time and one a minute by its own rule. */
async function fresh(): Promise<BrowserState | null> {
  try {
    const r = await neighbourFetch(GATE, "/api/check", { method: "POST", body: "{}", signal: AbortSignal.timeout(75_000) }), b = (await r.json().catch(() => null)) as Said | null
    return b?.ok && b.state ? { here: true, ...b.state } : null
  } catch { return null }
}

/** «Пришли ссылку на компьютер»: a message of this element's own bot, to the very person who pressed — Telegram on the computer opens the helper
 *  inside itself. Never the neighbour's page: it would open in a browser. */
async function link(lang: string, initData: string): Promise<boolean> {
  const who = checkInit(initData, token(), { allow: allowed() }) as { ok: boolean; user?: string }
  if (!who.ok || !who.user) return false
  const ru = lang === "ru"
  const r = await sendWithButtons(process.env, { chat: who.user, text: ru ? "Откройте это сообщение в Telegram на компьютере и нажмите кнопку: продолжим подключать браузер там." : "Open this message in Telegram on the computer and press the button: we go on connecting the browser there.", buttons: [{ label: ru ? "Подключить браузер" : "Connect the browser", href: `/${lang}/browser/connect` }], max: 1 })
  return r.ok
}

export async function POST(req: NextRequest, ctx: { params: Promise<{ lang: string }> }) {
  const who = await adminOfMiniApp(req)
  if (who !== 200) return say({ ok: false }, who)
  if (!fromOwnPage(req)) return say({ ok: false, error: "not-here" }, 403)
  const lang = LANGS.has((await ctx.params).lang) ? (await ctx.params).lang : "en"
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null
  const act = typeof b?.do === "string" ? b.do : "", initData = typeof b?.initData === "string" ? b.initData : ""
  if (act === "fresh") { const c = await fresh(); return c ? say({ ok: true, state: c }) : say({ ok: false, error: "silent" }, 502) }
  if (act === "link") return (await link(lang, initData)) ? say({ ok: true }) : say({ ok: false, error: "not-sent" }, 502)
  if (act !== "on" && act !== "off" && act !== "guide" && !HELPS.has(act)) return say({ ok: false, error: "bad-body" }, 400)
  // the number of the switch is asked first, so the signed minute is spent on the press alone
  const now = act === "on" || act === "off" ? await helper(true) : null
  if (now && typeof now.rev !== "number") return say({ ok: false, error: "silent" }, 502)
  const s = await signed(initData)
  if (!s.token) return say({ ok: false, error: s.error }, 403)
  if (now) {
    const r = await pressed("/api/gate", { my: act === "on", rev: now.rev }, s.token, 75_000)
    // turned: the answer carries the switch alone, the state is asked anew
    const after = r.body.state ? { here: true, ...r.body.state } : await state()
    return say({ ok: r.body.ok === true, ...(r.body.ok ? {} : { error: r.body.error ?? "silent" }), ...(after ? { state: after } : {}) }, r.status)
  }
  if (act === "guide") { const g = await pressed("/api/guide", { what: "google_app_password", name: lang === "ru" ? "Личный Штаб" : "Personal HQ", ...(b?.go === true ? { go: true } : {}) }, s.token, 75_000); return say(g.body, g.status) }
  const { do: _, initData: __, ...rest } = b as Record<string, unknown>
  const r = await pressed("/api/connect", { ...rest, do: act, lang }, s.token, act === "probe" ? 150_000 : 75_000)
  return say(r.body.state ? { ...r.body, state: { here: true, ...r.body.state } } : r.body, r.status)
}
