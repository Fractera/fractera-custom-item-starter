// @api the person's mail for this element: the state of the box, the letters of a day, topics, closed senders, settings, the way to the secure window
import { NextRequest, NextResponse } from "next/server"
import { chatSql } from "@/lib/chat/server"
import { messagesById } from "@/lib/chat/store.mjs"
import { elementDirOf } from "@/lib/cron/pen.mjs"
import { personLang } from "@/lib/cron/telegram"
import { smallNow } from "@/lib/cron/events/thread-bound"
import { readGroup } from "@/lib/mail/groups.mjs"
import { launchDay } from "@/lib/mail/launch"
import { forgetLetter, reminderOf, remindOfLetter } from "@/lib/mail/remind.mjs"
import { keepWhom, saidWill } from "@/lib/mail/say.mjs"
import { sayCard, willRemind } from "@/lib/mail/word.mjs"
import { coreUrlOf, neighbourFetch } from "@/lib/neighbour.mjs"
import { personZone } from "@/lib/projects/telegram.mjs"
import { adminOfMiniApp, fromOwnPage } from "../../../tg/_libs/admin-only"
import { personOf } from "../../../tg/_libs/person"

// THE MAIL (core step 1015, part 1; Roma, 2026-12-26, Telegram 4728, 4730, 4776). The box, the labels and the settings live in the element that gives `mailbox`; this door carries them to the screens and keeps
// no copy. Every answer is that element's own (its `GET /api/contract`), with `here`: false — no such element on this node.
//   GET                                   → { ok, here, state, box?, first?, reasons, settings, counts, looked }
//   GET ?day=2026-12-26                   → { ok, letters, waiting, done, rest, quiet }        the letters of one day by what is to be done with them
//   GET ?topics=1                         → { ok, since, letters, states, topics }
//   GET ?list=1[&topic][&state][&important][&cursor] → { ok, list, next }
//   GET ?closed=1                         → { ok, list }
//   GET ?letter=<id>                      → { ok, card, letters, remind? }                      its text is read from the box at that minute and kept nowhere; `remind` — «Напомню сегодня в 19:00», when a reminder of it stands
//   GET ?rules=1                          → { ok, list }                                         the rules of the person, the first one is always there (Roma, 4896)
//   GET ?group=<rule>[&cursor]            → { ok, rule, unread, list, next }                     the letters of one rule, the unread ones first; `offers` — by mailings, with { phrase, reading }
//   POST { do: "name", address, consent, host?, port? } → the state · { ok: false, error: "no_password" } — the box waits for the 16 letters · "servers_unknown", "no_consent", "bad_input"
//   POST { do: "password" }               → { ok, url }                                          a one-time address of the core's secure form; 🔒 the password never comes through this element
//   POST { do: "set", … }                 → { ok, settings, off? }
//   POST { do: "close", value, name? } · { do: "switch", id, on } · { do: "open", id } → { ok, list }   whose letters are not read
//   POST { do: "topic", name }            → the topics
//   POST { do: "rule-try", text, draft? } → { ok, draft, fits, unclear? }                        how a rule was understood; nothing is kept · { do: "rule-keep", id, chat } · { do: "rule-chat", id, chat } · { do: "rule-drop", id }
//   POST { do: "group-seen", id }         → { ok }                                               the person opened the group: its card in the chat turns thin
//   POST { do: "mark", id, topic?, state?, remember? } → { ok, thread, rule? }
//   POST { do: "look" }                   → { ok, began }
//   POST { do: "remind" | "unremind", id } → { ok, when }                                       «Напомнить вечером» of an urgent letter: an entry of this element's own calendar, never a thing of the mail
// A press only from this element's own page. No model, no timer; admin only, never cached.
export const dynamic = "force-dynamic"

const GATE = "provides:mailbox"
type Json = Record<string, unknown>
type Got = { status: number; body: Json }
const say = (body: object, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } })
const absent = (e: unknown) => /no element on this node gives/i.test(String((e as Error)?.message))
const ID = /^[A-Za-z0-9_-]{1,64}$/, DAY = /^\d{4}-\d{2}-\d{2}$/
const words = (v: unknown, n: number) => (typeof v === "string" && v.trim() && v.length <= n ? v.trim() : null)

/** One question to the mail; its refusals come through as they are, with their words. */
async function ask(path: string, { method = "GET", body = null as Json | null, ms = 8000 } = {}): Promise<Got> {
  try {
    const r = await neighbourFetch(GATE, path, { method, ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(ms) })
    const b = (await r.json().catch(() => null)) as Json | null
    return b ? { status: r.status, body: r.ok ? { ...b, here: true } : { ...b, ok: false, here: true } } : { status: 502, body: { ok: false, error: "silent" } }
  } catch (e) { return absent(e) ? { status: 200, body: { ok: true, here: false } } : { status: 502, body: { ok: false, error: "silent" } } }
}
const q = (path: string, more: Record<string, string | null | undefined> = {}) => { const p = new URLSearchParams({ lang: personLang() }); for (const [k, v] of Object.entries(more)) if (v) p.set(k, v); return `${path}?${p}` }

export async function GET(req: NextRequest) {
  const who = await adminOfMiniApp(req)
  if (who !== 200) return say({ ok: false }, who)
  const at = req.nextUrl.searchParams, day = at.get("day"), letter = at.get("letter"), group = at.get("group")
  if ((day !== null && !DAY.test(day)) || (letter !== null && !ID.test(letter)) || (group !== null && !ID.test(group))) return say({ ok: false, error: "bad_input" }, 400)
  const r = day ? await ask(q("/api/mail-day", { day, zone: personZone(process.env) }))
    : letter ? await ask(q("/api/mail-letter", { id: letter }), { ms: 30_000 })
    : at.get("topics") ? await ask(q("/api/mail-topics"))
    : at.get("rules") ? await ask(q("/api/mail-rules"))
    : group ? await ask(q("/api/mail-group", { id: group, cursor: at.get("cursor") }))
    : at.get("closed") ? await ask(q("/api/mail-closed"))
    : at.get("list") ? await ask(q("/api/mail-threads", { topic: at.get("topic"), state: at.get("state"), important: at.get("important"), cursor: at.get("cursor") }))
    : await ask(q("/api/mailbox"))
  return say(letter && r.status === 200 && r.body.here ? { ...r.body, ...remindOf(letter) } : r.body, r.status)
}

const clockNow = () => ({ now: Date.now(), zone: personZone(process.env), lang: personLang() })
/** A reminder of this letter stands: when, in words. */
const remindOf = (id: string) => { const at = reminderOf(elementDirOf(), id); return at ? { remind: willRemind(at, clockNow()) } : {} }
/** «Напомнить вечером» and «Не надо» (the agreed screen 21): the entry of the calendar, then the message in the bot says it too. A letter nobody was told of is asked of the mail by its name. */
async function remind(id: string, on: boolean): Promise<Got> {
  const dir = elementDirOf(), how = clockNow(), io = { sql: chatSql, env: process.env }
  if (!on) { await forgetLetter(dir, id); await saidWill(io, id, null); return { status: 200, body: { ok: true, when: null } } }
  const kept = (await messagesById(chatSql, [`mail-urgent-${id}-*`]))[0]?.metadata?.mail as { title?: string } | undefined
  const found = kept?.title ? null : await ask(q("/api/mail-threads", { ids: id })), card = (found?.body.list as Json[] | undefined)?.find((c) => c.id === id)
  if (!kept?.title && !card) return found?.status === 200 ? { status: 404, body: { ok: false, error: "gone" } } : { status: 502, body: { ok: false, error: "silent" } }
  const { at } = await remindOfLetter(dir, { id, title: kept?.title ?? sayCard(card, how), zone: how.zone })
  await saidWill(io, id, at)
  return { status: 200, body: { ok: true, when: willRemind(at, how) } }
}

/** The one-time address of the core's form for the password this element gives the mail. */
async function password(): Promise<Got> {
  const url = coreUrlOf(), key = process.env.SETTINGS_SECRET?.trim()
  if (!url || !key) return { status: 503, body: { ok: false, error: "no-core" } }
  try {
    const r = await fetch(`${url}/api/node/my-keys`, { method: "POST", headers: { "x-node-key": key, "content-type": "application/json" }, body: JSON.stringify({ name: "MAIL_PASSWORD", gives: "mailbox", link: true, lang: personLang() }), cache: "no-store", signal: AbortSignal.timeout(10_000) })
    const c = (await r.json().catch(() => null)) as { ok?: boolean; url?: string; reason?: string } | null
    return c?.ok && c.url ? { status: 200, body: { ok: true, url: c.url } } : { status: 502, body: { ok: false, error: c?.reason ?? `core-${r.status}` } }
  } catch { return { status: 502, body: { ok: false, error: "core-silent" } } }
}

/** The settings a screen may change; anything else is not heard. */
function settingsOf(b: Json): Json {
  const out: Json = {}
  for (const k of ["on", "gmailLabels", "urgentNow", "spamOut"]) if (typeof b[k] === "boolean") out[k] = b[k]
  const d = b.digest as { on?: unknown; at?: unknown } | null | undefined
  if (d && typeof d.on === "boolean" && typeof d.at === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(d.at)) out.digest = { on: d.on, at: d.at }
  const name = words(b.name, 80)
  return name ? { ...out, name } : out
}

async function done(b: Json, who: string | null): Promise<Got> {
  const lang = personLang(), post = (path: string, body: Json, ms?: number) => ask(path, { method: "POST", body: { ...body, lang }, ...(ms ? { ms } : {}) })
  const id = typeof b.id === "string" && ID.test(b.id) ? b.id : null
  if (b.do === "password") return password()
  if (b.do === "name" && words(b.address, 254)) {
    const host = words(b.host, 253), port = Number(b.port)
    // whoever connects the box is the one it is told to: the digest and an urgent letter go to nobody else the bot admitted
    keepWhom(process.env, who)
    // the sign-in is checked at once: a mail server may think for half a minute
    return post("/api/mailbox", { address: words(b.address, 254), consent: b.consent === true, since: await launchDay(personZone(process.env)), ...(words(b.name, 80) ? { name: words(b.name, 80) } : {}), ...(host ? { imap: { host, port: Number.isInteger(port) && port > 0 && port < 65536 ? port : 993 } } : {}) }, 45_000)
  }
  if (b.do === "set") { const s = settingsOf(b); return Object.keys(s).length ? post("/api/mail-settings", { ...s, zone: personZone(process.env) }, 45_000) : { status: 400, body: { ok: false, error: "bad_input" } } }
  if (b.do === "close" && words(b.value, 200)) return post("/api/mail-closed", { value: words(b.value, 200), ...(words(b.name, 80) ? { name: words(b.name, 80) } : {}) })
  if (b.do === "switch" && id && typeof b.on === "boolean") return post("/api/mail-closed", { id, on: b.on })
  if (b.do === "open" && id) return ask("/api/mail-closed", { method: "DELETE", body: { id, lang } })
  if (b.do === "topic" && words(b.name, 60)) return post("/api/mail-topics", { name: words(b.name, 60) })
  if (b.do === "mark" && id) {
    const topic = typeof b.topic === "string" && ID.test(b.topic) ? { topic: b.topic } : {}, state = ["wait_me", "wait_them", "act", "know", "noise"].includes(String(b.state)) ? { state: b.state } : {}
    return post("/api/mail-threads", { id, ...topic, ...state, ...(b.remember === "thread" || b.remember === "sender" ? { remember: b.remember } : {}) })
  }
  // a rule is understood by a model that reads the freshest letters: it may think for half a minute
  if (b.do === "rule-try" && words(b.text, 600)) return post("/api/mail-rules", { text: words(b.text, 600), zone: personZone(process.env), ...(typeof b.draft === "string" && ID.test(b.draft) ? { draft: b.draft } : {}) }, 120_000)
  if (b.do === "rule-keep" && id) return post("/api/mail-rules", { keep: id, chat: b.chat === true }, 45_000)
  if (b.do === "rule-chat" && id && typeof b.chat === "boolean") return post("/api/mail-rules", { id, chat: b.chat })
  if (b.do === "rule-drop" && id) return ask("/api/mail-rules", { method: "DELETE", body: { id, lang }, ms: 45_000 })
  if (b.do === "group-seen" && id) {
    const r = await post("/api/mail-group", { id, seen: true })
    if (r.status === 200 && await readGroup({ sql: chatSql, lang, zone: personZone(process.env) }, id)) smallNow()
    return r
  }
  if (b.do === "look") return post("/api/mail-look", {})
  if ((b.do === "remind" || b.do === "unremind") && id) return remind(id, b.do === "remind")
  return { status: 400, body: { ok: false, error: "bad_input" } }
}

export async function POST(req: NextRequest) {
  const who = await adminOfMiniApp(req)
  if (who !== 200) return say({ ok: false }, who)
  if (!fromOwnPage(req)) return say({ ok: false, error: "not-here" }, 403)
  const b = (await req.json().catch(() => null)) as Json | null
  if (!b) return say({ ok: false, error: "bad_input" }, 400)
  const r = await done(b, personOf(req).who)
  return say(r.body, r.status)
}
