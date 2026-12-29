// @api the chat of a day in the Mini App: the talk of planning with its live cards, the open question with its keys, the person's words and presses
import { NextRequest, NextResponse } from "next/server"
import { sweepNow, turnNow } from "@/lib/cron/events/thread-bound"
import { elementDirOf } from "@/lib/cron/pen.mjs"
import { personLang } from "@/lib/cron/telegram"
import { dayChat } from "@/lib/engine/day-chat.mjs"
import { comeIn, press, takeUp, write } from "@/lib/engine/desk-door.mjs"
import { isDay, seenNow, stateOf } from "@/lib/engine/desk.mjs"
import { matterSheet, tickEvent, untickEvent } from "@/lib/engine/matter-sheet.mjs"
import { personZone } from "@/lib/projects/telegram.mjs"
import { getNode } from "@/lib/projects/threads.mjs"
import { adminOfMiniApp, fromOwnPage } from "../../_libs/admin-only"
import { sql } from "../../_libs/day"
import { marker } from "../../_libs/mark"
import { personOf } from "../../_libs/person"

// THE DAY'S CHAT (core step 1011-11; Roma, 2026-12-24, Telegram 4252, 4270, 4285, 4293). «План» reads and writes here.
//   GET ?[day=YYYY-MM-DD][&before=<message>][&model=][&change=<matter>][&seen=1] → { ok, day, today, messages, before, thinking, question, change? }   `day` — today when not named; the cards among the messages are counted at this very reading
//                                (`lib/engine/day-chat.mjs`); `question` — the open one with its keys, of this very chat; `before` in the answer — there is an older page; `change` — the name of the plan they pressed «Изменить» on
//   GET ?matter=<id> → { ok, matter: { id, title, state, today, day, draft, events, people } }   the artifact and the map of ONE matter, counted now (`lib/engine/matter-sheet.mjs`)
//   POST { do: "tick", matter, event }                     → { ok }   a tick on that sheet: the event is done
//   POST { do: "in", point? }                              → { ok }   they opened it: the bot's button goes, an unanswered question comes over from the day before
//   POST { do: "offer", offer }                             → { ok, begun }   they came by the key «Запланировать» under an ordinary answer: what it kept becomes a plan, once
//   POST { do: "write", text, day?, model?, effort?, by?, change? } → { ok, stopped?, erase? }   their words, into the chat of today or of a day ahead; never the router's
//   POST { do: "press", question, v, place?, keep? }       → { ok, picked?, model? }   one key
// `seen=1` — the screen itself, open before their eyes, asks: only this marks them present (the bot then sends no way in).
// Refusals: 400 a bad body · 403 not from this very page · 409 `gone`, `nothing`, `no-button`, `need-place` (with `as`: whose place this key wants) and those of `tg/api/ask`. No thought is waited for: `thinking`
// says that one goes on, the open screen asks again while it does and stops with it. Locked as every door of the Mini App, never cached.
export const dynamic = "force-dynamic"

const say = (body: object, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } })
const ID = /^[A-Za-z0-9_-]{1,64}$/
const text = (v: unknown, n: number) => (typeof v === "string" && v.length <= n ? v : null)
type Place = { name?: string; address?: string; lat: number; lon: number }
/** A point of a body, or null; its words are cut by the engine. */
function placeIn(v: unknown): Place | null {
  const p = v as Partial<Place> | null
  if (!p || typeof p !== "object" || !Number.isFinite(p.lat) || !Number.isFinite(p.lon)) return null
  return { lat: p.lat as number, lon: p.lon as number, ...(text(p.name, 200) ? { name: p.name } : {}), ...(text(p.address, 400) ? { address: p.address } : {}) }
}

export async function GET(req: NextRequest) {
  const who = await adminOfMiniApp(req)
  if (who !== 200) return say({ ok: false }, who)
  const q = req.nextUrl.searchParams, day = q.get("day"), before = q.get("before")
  if ((day !== null && !isDay(day)) || (before !== null && !ID.test(before))) return say({ ok: false, error: "bad-day" }, 400)
  const lang = personLang(), zone = personZone(process.env), of = q.get("matter")
  try {
    if (of !== null) {
      const matter = ID.test(of) ? await matterSheet(sql, { dir: elementDirOf(), id: of, zone, mark: marker(req.nextUrl.pathname.split("/")[1] || "en") }) : null
      return matter ? say({ ok: true, matter }) : say({ ok: false, error: "no-matter" }, 404)
    }
    const chat = await dayChat(sql, { dir: elementDirOf(), day, before, lang, href: req.nextUrl.pathname.split("/")[1] || "en", zone })
    if (chat.day < chat.today || before) return say({ ok: true, ...chat, thinking: false, question: null })
    if (q.get("seen") === "1") seenNow(process.env)
    const id = q.get("change"), file = id && ID.test(id) ? await getNode(sql, id) : null, change = file && !["done", "cancelled"].includes(file.state) ? { id: file.id, title: file.title } : null
    return say({ ok: true, ...chat, ...(await stateOf(sql, { lang, model: q.get("model"), day: chat.day })), change })
  } catch (err) {
    if (/is not in chat/.test(String((err as Error)?.message))) return say({ ok: false, error: "not-in-chat" }, 404)
    console.error("[tg] the chat of the day was not read:", err)
    return say({ ok: false, error: "no-data" }, 503)
  }
}

export async function POST(req: NextRequest) {
  const who = await adminOfMiniApp(req)
  if (who !== 200) return say({ ok: false }, who)
  if (!fromOwnPage(req)) return say({ ok: false, error: "not-here" }, 403)
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null
  const at = { sql, dir: elementDirOf(), env: process.env, lang: personLang(), zone: personZone(process.env), person: personOf(req), now: new Date() }
  try {
    if (b?.do === "in") return say(await comeIn(at, { point: placeIn(b.point) }))
    if (b?.do === "offer" && ID.test(text(b.offer, 64) ?? "")) {
      const r = await takeUp(at, { offer: b.offer as string })
      if (r.begun) turnNow()
      return say(r)
    }
    if (b?.do === "write" && text(b.text, 4000)?.trim()) {
      const r = await write(at, { text: b.text as string, model: text(b.model, 12), effort: text(b.effort, 12), by: b.by === "person" ? "person" : null, change: text(b.change, 64), day: text(b.day, 10) })
      if (!r.ok) return say({ ok: false, error: r.why }, 400)
      if ((r as { erase?: string }).erase === "done") sweepNow()
      turnNow()
      return say(r)
    }
    if (b?.do === "press" && text(b.question, 64) && text(b.v, 64)) {
      const r = await press(at, { question: b.question as string, v: b.v as string, place: placeIn(b.place), keep: b.keep === true }) as { ok: boolean; why?: string; as?: string }
      if (!r.ok) return say({ ok: false, error: r.why, ...(r.as ? { as: r.as } : {}) }, 409)
      turnNow()
      return say(r)
    }
    if (b?.do === "tick" && ID.test(text(b.matter, 64) ?? "") && ID.test(text(b.event, 64) ?? "")) {
      const r = await tickEvent(sql, at.dir, { matter: b.matter as string, event: b.event as string, zone: at.zone, lang: at.lang }) as { ok: boolean; why?: string }
      return r.ok ? say(r) : say({ ok: false, error: r.why ?? "gone" }, 409)
    }
    if (b?.do === "untick" && ID.test(text(b.matter, 64) ?? "") && ID.test(text(b.event, 64) ?? "")) {
      const r = await untickEvent(sql, at.dir, { matter: b.matter as string, event: b.event as string, lang: at.lang }) as { ok: boolean; why?: string }
      return r.ok ? say(r) : say({ ok: false, error: r.why ?? "gone" }, 409)
    }
    return say({ ok: false, error: "bad-body" }, 400)
  } catch (err) {
    console.error("[tg] the chat of the day was not written:", err)
    return say({ ok: false, error: "failed" }, 500)
  }
}
