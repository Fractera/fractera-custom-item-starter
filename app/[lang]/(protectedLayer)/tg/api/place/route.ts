// @api where the person is and where a step happened — the Mini App sends a point, marks a step, sets «где я был», sends a place to the chat
import { NextRequest, NextResponse } from "next/server"
import { ticketOfCookie, readTicket } from "@/lib/auth/telegram-ticket.mjs"
import { elementDirOf, readSchedule, saveSchedule } from "@/lib/cron/pen.mjs"
import { saidNow } from "@/lib/day/say.mjs"
import { db } from "@/lib/db"
import { checkPoint, NEAR_MESSAGE_MAX, nearMessage } from "@/lib/projects/near.mjs"
import { addPoint, markEventPlace, placeMode, placesOfEvents, PLACE_MODES, pointOf, setSetting } from "@/lib/projects/places.mjs"
import { askDoneText, declineAsk, getAsk, isAskId, savePlace, usePlace } from "@/lib/projects/my-places.mjs"
import { joinPlace } from "@/lib/projects/where.mjs"
import { closeAsk, keepReply, sendPlace, sendWithButtons } from "@/lib/projects/telegram.mjs"
import { isId } from "@/lib/projects/threads.mjs"
import { adminOfMiniApp } from "../../_libs/admin-only"
import { personOf } from "../../_libs/person"

// THE PLACES' ONE DOOR (node step 917; Roma, Telegram 4026, 4030, 4034). The Mini App is the only source of a point: Telegram's
// LocationManager answers it, and the agent's Telegram plugin drops location messages (measured 2026-12-06).
//   GET                                       → { mode, near }           «где я был»: `press` (default) or `open`; `near` — how many
//                                                reminders by place wait (918): only then the Mini App takes a silent point at its opening
//   GET ?list=1                               → { mode, near, list, firedToday }  918: the screen «Geo» — every armed reminder with its
//                                                place, circle, words and matter; the browser measures the distances from its own point
//   POST { kind: "point", lat, lon, accuracy } → { ok, near }            a point of the track (at «Рядом», at an opening in `open` mode)
//   POST { kind: "mark", event, lat, lon, accuracy } → { ok, near }      «Отметить место» of a step: its own place, and a track point
//   POST { kind: "check", lat, lon, accuracy } → { ok, near }            918: a point for the circles only (an opening in `press` mode
//                                                while a reminder waits) — never kept in the track
//   918 (Roma, Telegram 4047, 4088: «если ты не получил уведомление … то сам виноват»; «ищем соответствующие геопозицию на текущий
//   момент связанные с ней Напоминания»): EVERY point checks every circle at once — the catch-up of all a pocketed phone missed; the
//   circles it is inside and visits anew fire as ONE message through this element's own bot, a button per matter, to the Telegram id of
//   the ticket; the matter's reminder step is written only when it reached them. `near` — { due, sent }; no model, nothing resident.
//   POST { kind: "mode", mode }                → { ok, mode }
//   993-9 (Roma 3426, 3440) — the place question's window «Новое место» (the person's places and the map's search — `tg/api/places`):
//   POST { kind: "ask", ask }                  → { ok, ask }             the question
//   POST { kind: "use-place", ask, place }     → { ok, ask }             a place already kept: the event takes it, nothing new is written
//   POST { kind: "save-place", ask, name, lat, lon, address, source: here|map } → { ok, ask }   a place of whoever pressed, and the event's own
//   POST { kind: "decline", ask }              → { ok, ask }             «Не запоминать» — never asked again
//   993-15 (Roma 3524): an answer that changed the question — its own message (Telegram and the chat store) becomes the outcome's words
//                                                with no buttons; a second press of a closed question changes nothing
//   POST { kind: "send", event }               → { ok }                  the step's place into the person's chat through this element's own
//                                                bot (Telegram's own map, which offers the phone's other maps) — only to the Telegram id of
//                                                the ticket the Mini App was opened with, and only one this bot admitted
// Locked like every door of the Mini App; never cached — the person's own whereabouts.
export const dynamic = "force-dynamic"

const NO_STORE = { "Cache-Control": "no-store" }
const answer = (body: object, status = 200) => NextResponse.json(body, { status, headers: NO_STORE })
type Row = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any
const sql = async (text: string, params: unknown[] = []): Promise<Row[]> =>
  /^\s*(select|with|pragma)\b/i.test(text) ? ((await db.prepare(text).all(...params)) as Row[]) : (await db.prepare(text).run(...params), [])
const chatOf = (req: NextRequest) => readTicket(ticketOfCookie(req.headers.get("cookie")), process.env.SETTINGS_SECRET ?? "")

/** 918: the circles this point is inside — one message through this element's bot; a check that fails never loses the point itself. */
async function nearOf(req: NextRequest, point: { lat: number; lon: number; accuracy: number | null }) {
  const lang = req.nextUrl.pathname.split("/")[1] || "en"
  const chat = chatOf(req)
  try {
    const r = await checkPoint(sql, point, async (items: Row[]) => {
      if (!chat) return { ok: false, detail: "not-in-telegram" }
      const m = nearMessage(items, lang)
      return sendWithButtons(process.env, { chat, text: m.text, buttons: m.buttons, max: NEAR_MESSAGE_MAX })
    }, { lang })
    return { due: r.due, sent: r.sent }
  } catch (err) {
    console.error("[tg] the reminders by place are not checked:", err)
    return null
  }
}

/** Core step 1006-1: the place is kept — the steps of that matter that named it and waited without a point take it, on their calendar entries. 1009:
 *  now the node's map can say whether they make it. → the line about it for the question's outcome; what does not fit goes as a message of its own */
async function joinSteps(req: NextRequest, ask: { thread: string; kind: string; place: string | null; name: string | null }): Promise<string | null> {
  if (!ask.place || !ask.name) return null
  try {
    const dir = elementDirOf()
    const plan = readSchedule(dir)
    const waited = plan.schedules.filter((s: Row) => s.thread === ask.thread && s.place && !s.place.id).map((s: Row) => s.id)
    if (!joinPlace(plan, { thread: ask.thread, said: ask.kind, place: { id: ask.place, name: ask.name } })) return null
    saveSchedule(dir, plan)
    const lang = req.nextUrl.pathname.split("/")[1] || "en"
    const chat = chatOf(req)
    let line: string | null = null
    for (const s of plan.schedules.filter((x: Row) => waited.includes(x.id) && x.place?.id === ask.place)) {
      const said = await saidNow([sql, dir, s.id, { lang, person: personOf(req) }])
      if (!said?.alarm) { line ??= said?.line ?? null; continue }
      if (!chat || !said.line || !said.ask) continue
      const m = await sendWithButtons(process.env, { chat, text: said.line, buttons: said.buttons.map((b) => ({ ...b, row: 1 })), max: 2 })
      if (m.ok) await keepReply(sql, { files: [ask.thread], chat, messageId: m.messageId, text: said.line, rows: [said.buttons], ask: said.ask })
    }
    return line
  } catch (err) { console.error("[tg] the steps that waited for the place did not take it:", err); return null }
}

/** 993-15: the question answered — its own messages turn into the outcome's words, without buttons; a failure here never loses what the
 *  person saved. → how many messages were closed, or null */
async function closeQuestion(req: NextRequest, ask: { id: string; kind: string }, state: "saved" | "declined", name: string | null, more: string | null = null) {
  const lang = req.nextUrl.pathname.split("/")[1] || "en"
  try {
    return (await closeAsk(sql, process.env, { ask: ask.id, text: [askDoneText({ lang, state, name, kind: ask.kind }), more].filter(Boolean).join("\n") })).messages
  } catch (err) {
    console.error("[tg] the place question's message is not closed:", err)
    return null
  }
}

export async function GET(req: NextRequest) {
  const who = await adminOfMiniApp(req)
  if (who !== 200) return answer({ ok: false }, who)
  try {
    const waiting = Number((await sql("SELECT COUNT(*) AS n FROM tg_place_reminders WHERE state = 'armed'"))[0]?.n ?? 0)
    if (req.nextUrl.searchParams.get("list") !== "1") return answer({ ok: true, mode: await placeMode(sql), near: waiting })
    const midnight = new Date()
    midnight.setHours(0, 0, 0, 0)
    const rows = await sql(`SELECT r.id, r.name, r.words, r.kind, r.radius_m, r.lat, r.lon, r.fired_at, r.thread, n.title, n.project
      FROM tg_place_reminders r LEFT JOIN tg_nodes n ON n.id = r.thread WHERE r.state = 'armed' ORDER BY r.created_at DESC LIMIT 500`)
    const list = rows.map((r) => ({ id: r.id, name: r.name, words: r.words, kind: r.kind, radius: r.radius_m, lat: r.lat, lon: r.lon,
      firedAt: r.fired_at ?? null, file: r.title ? { id: r.thread, title: r.title, project: r.project } : null }))
    const firedToday = Number((await sql("SELECT COUNT(*) AS n FROM tg_place_reminders WHERE fired_at >= ?", [Math.floor(midnight.getTime() / 1000)]))[0]?.n ?? 0)
    return answer({ ok: true, mode: await placeMode(sql), near: waiting, list, firedToday })
  } catch { return answer({ ok: false, error: "no-data" }, 503) }
}

export async function POST(req: NextRequest) {
  const who = await adminOfMiniApp(req)
  if (who !== 200) return answer({ ok: false }, who)
  let b: { kind?: unknown; lat?: unknown; lon?: unknown; accuracy?: unknown; event?: unknown; mode?: unknown; ask?: unknown; name?: unknown; source?: unknown; place?: unknown; address?: unknown }
  try { b = await req.json() } catch { return answer({ ok: false, error: "bad-body" }, 400) }
  try {
    if (b.kind === "mode") {
      if (typeof b.mode !== "string" || !PLACE_MODES.includes(b.mode)) return answer({ ok: false, error: "bad-mode" }, 400)
      await setSetting(sql, "places-mode", b.mode)
      return answer({ ok: true, mode: b.mode })
    }
    if (b.kind === "ask" || b.kind === "save-place" || b.kind === "decline" || b.kind === "use-place") {
      if (!isAskId(b.ask)) return answer({ ok: false, error: "no-ask" }, 404)
      const ask = await getAsk(sql, b.ask as string)
      if (!ask) return answer({ ok: false, error: "no-ask" }, 404)
      const person = personOf(req)
      if (b.kind === "ask") return answer({ ok: true, ask: { id: ask.id, kind: ask.kind, title: ask.title, state: ask.state } })
      if (b.kind === "use-place") {
        if (typeof b.place !== "string" || !b.place) return answer({ ok: false, error: "no-place" }, 400)
        const u = await usePlace(sql, { ask: ask.id, place: b.place, person })
        const day = u.already ? null : await joinSteps(req, u)
        const closed = u.already ? 0 : await closeQuestion(req, u, "saved", u.name, day)
        return answer({ ok: true, ask: { id: u.id, kind: u.kind, title: u.title, state: u.state }, closed })
      }
      if (b.kind === "decline") {
        const d = await declineAsk(sql, ask.id)
        const closed = d.already ? 0 : await closeQuestion(req, d, "declined", null)
        return answer({ ok: true, ask: { id: d.id, kind: d.kind, title: d.title, state: d.state }, closed })
      }
      if (!pointOf(b.lat, b.lon)) return answer({ ok: false, error: "bad-point" }, 400)
      if (typeof b.name !== "string" || !b.name.trim()) return answer({ ok: false, error: "no-name" }, 400)
      const source = b.source === "map" ? "map" : "here"
      // the phone's own point is a point of the track too; a point of the map is never the person's whereabouts
      if (source === "here") await addPoint(sql, { lat: Number(b.lat), lon: Number(b.lon), accuracy: typeof b.accuracy === "number" ? b.accuracy : null, source: "my-place", who: person.who })
      const s = await savePlace(sql, { ask: ask.id, name: b.name, lat: Number(b.lat), lon: Number(b.lon), source, person, address: typeof b.address === "string" ? b.address : null })
      const day = s.already ? null : await joinSteps(req, s)
      const closed = s.already ? 0 : await closeQuestion(req, s, "saved", s.name, day)
      return answer({ ok: true, ask: { id: s.id, kind: s.kind, title: s.title, state: s.state }, closed })
    }
    if (b.kind === "send") {
      if (!isId(b.event)) return answer({ ok: false, error: "bad-event" }, 400)
      const chat = chatOf(req)
      if (!chat) return answer({ ok: false, error: "not-in-telegram" }, 409)
      const ev = (await sql("SELECT id, at, happened_at FROM tg_thread_events WHERE id = ?", [b.event]))[0]
      const place = ev ? (await placesOfEvents(sql, [ev as { id: string; at: number }])).get(ev.id) : null
      if (!place || place.lat === null) return answer({ ok: false, error: "no-point" }, 404)
      const r = await sendPlace(process.env, { chat, name: place.name, lat: place.lat, lon: place.lon })
      return answer({ ok: r.ok, detail: r.ok ? undefined : r.detail }, r.ok ? 200 : 502)
    }
    if (b.kind !== "point" && b.kind !== "mark" && b.kind !== "check") return answer({ ok: false, error: "bad-kind" }, 400)
    if (!pointOf(b.lat, b.lon)) return answer({ ok: false, error: "bad-point" }, 400)
    const accuracy = typeof b.accuracy === "number" ? b.accuracy : null
    const point = { lat: Number(b.lat), lon: Number(b.lon), accuracy }
    if (b.kind === "mark" && !isId(b.event)) return answer({ ok: false, error: "bad-event" }, 400)
    // a `check` point is for the circles only: the person's track keeps what they pressed for, or every opening in `open` mode
    if (b.kind !== "check") await addPoint(sql, { ...point, source: b.kind === "mark" ? "mark" : "mini-app", who: personOf(req).who })
    if (b.kind === "mark") await markEventPlace(sql, { event: b.event as string, lat: point.lat, lon: point.lon, source: "mark" })
    return answer({ ok: true, near: await nearOf(req, point) })
  } catch (err) {
    console.error("[tg] a place is not kept:", err)
    return answer({ ok: false, error: "failed" }, 500)
  }
}
