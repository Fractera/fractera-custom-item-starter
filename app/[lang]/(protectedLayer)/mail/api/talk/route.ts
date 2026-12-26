// @api the chat of the mail of a day: its kept talk, the person's question and the answer out of the letters, a reply that goes after their «да»
import { NextRequest, NextResponse } from "next/server"
import { chatSql } from "@/lib/chat/server"
import { isId, loadChat } from "@/lib/chat/store.mjs"
import { personLang } from "@/lib/cron/telegram"
import { beginReply, lookAfter, pressDraft } from "@/lib/mail/reply.mjs"
import { askMailTalk, chatOfMail, PAGE } from "@/lib/mail/talk.mjs"
import { neighbourFetch } from "@/lib/neighbour.mjs"
import { personZone } from "@/lib/projects/telegram.mjs"
import { adminOfMiniApp, fromOwnPage } from "../../../tg/_libs/admin-only"
import { personOf } from "../../../tg/_libs/person"

// THE CHAT OF THE MAIL OF A DAY (core step 1015; `lib/mail/talk.mjs`).
//   GET ?day=2026-12-26[&before=<message>]   → { ok, messages, before, busy, going }   `going` — replies whose end is not known yet: the mail is asked about them at this reading
//   POST { day, text, model?, effort? }      → { ok, id, kind }       the words are kept, the mail is asked, its answer is kept; `busy` — an answer to the last one is still being made
//   POST { day, id, press, hash? }           → { ok, state }          a key of a card (`draft-face.mjs`): send · change · to:<letter> · to:all · no · went · notwent; `hash` — of the text they saw, `other_text` — it is another one now
//   POST { day, reply: <letter> }            → { ok }                 «Ответить» of a letter's page: the talk asks what to say
// The mail's own words of a refusal become an answer in the talk: nothing asked here stays without one. Only from this element's own page; admin only, never cached.
export const dynamic = "force-dynamic"

const say = (body: object, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } })
const DAY = /^\d{4}-\d{2}-\d{2}$/
const MODELS = new Set(["opus", "sonnet", "haiku"]), EFFORTS = new Set(["low", "medium", "high", "xhigh", "max"])
/** One question of a person at a time: the second one waits for the answer to the first. */
const asking = new Set<string>()

async function call(method: string, path: string, body?: object): Promise<Record<string, unknown>> {
  try {
    const r = await neighbourFetch("provides:mailbox", path, { method, ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(method === "GET" ? 8000 : 190_000) })
    return ((await r.json().catch(() => null)) as Record<string, unknown> | null) ?? { ok: false, error: "silent" }
  } catch (e) { return { ok: false, error: /no element on this node gives/i.test(String((e as Error)?.message)) ? "no_box" : "silent" } }
}
const about = (day: string, lang: string) => ({ sql: chatSql, call, chat: chatOfMail(day), day, lang: personLang(), base: `/${lang === "ru" ? "ru" : "en"}/mail`, zone: personZone(process.env) })

export async function GET(req: NextRequest, ctx: { params: Promise<{ lang: string }> }) {
  const who = await adminOfMiniApp(req)
  if (who !== 200) return say({ ok: false }, who)
  const day = req.nextUrl.searchParams.get("day") ?? "", before = req.nextUrl.searchParams.get("before")
  if (!DAY.test(day) || (before !== null && !isId(before))) return say({ ok: false, error: "bad_input" }, 400)
  try {
    // while a press or a question is being answered its own turn writes the talk
    const going = before === null && !asking.has(day) ? await lookAfter(about(day, (await ctx.params).lang)).catch(() => 0) : 0
    const page = await loadChat(chatSql, chatOfMail(day), { limit: PAGE, ...(before ? { before } : {}) })
    return say({ ok: true, messages: page.messages, before: page.before, busy: asking.has(day), going })
  } catch (err) {
    console.error("[mail] the chat of the day was not read:", err)
    return say({ ok: false, error: "no-data" }, 503)
  }
}

export async function POST(req: NextRequest, ctx: { params: Promise<{ lang: string }> }) {
  const who = await adminOfMiniApp(req)
  if (who !== 200) return say({ ok: false }, who)
  if (!fromOwnPage(req)) return say({ ok: false, error: "not-here" }, 403)
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null
  const day = String(b?.day ?? ""), text = typeof b?.text === "string" ? b.text.trim() : ""
  const press = typeof b?.press === "string" && /^[a-z]{2,8}(:[A-Za-z0-9_-]{1,64})?$/.test(b.press) && isId(b?.id) ? { id: String(b?.id), press: b.press, hash: String(b?.hash ?? "") } : null, letter = isId(b?.reply) ? String(b?.reply) : null
  if (!DAY.test(day) || (!press && !letter && (!text || text.length > 1000))) return say({ ok: false, error: "bad_input" }, 400)
  if (asking.has(day)) return say({ ok: false, error: "busy" }, 409)
  asking.add(day)
  try {
    const { lang } = await ctx.params, io = about(day, lang)
    if (press) return say(await pressDraft(io, press))
    if (letter) return say(await beginReply(io, letter))
    const model = MODELS.has(String(b?.model)) ? String(b?.model) : null
    return say(await askMailTalk({ ...io, text, person: personOf(req).who ?? "me", model, effort: model && EFFORTS.has(String(b?.effort)) ? String(b?.effort) : null }))
  } catch (err) {
    console.error("[mail] the question was not kept:", err)
    return say({ ok: false, error: "failed" }, 500)
  } finally { asking.delete(day) }
}
