// @api the Mini App reads and writes the conversation of a matter
import { NextRequest, NextResponse } from "next/server"
import { readTicket, ticketOfCookie } from "@/lib/auth/telegram-ticket.mjs"
import { chatSql } from "@/lib/chat/server"
import { inputOf, pageOf, stateOf } from "@/lib/chat/doors.mjs"
import { linesBefore, personChat, runMatter, runNow, wordsTask } from "@/lib/matters/dispatch.mjs"
import { elementDir } from "@/lib/cron/due"
import { personLang } from "@/lib/cron/telegram"
import { sweepNow, turnNow } from "@/lib/cron/events/thread-bound"
import { asksNow } from "@/lib/engine/answer.mjs"
import { saveMessage } from "@/lib/chat/store.mjs"
import { eraseHeard } from "@/lib/engine/erase.mjs"
import { branchMoved, said as heard } from "@/lib/engine/loop.mjs"
import { byOf } from "@/lib/matters/choice.mjs"
import { keepRaise, lastRunModel, raiseOf } from "@/lib/matters/raises.mjs"
import { facesOf } from "@/lib/projects/matter-card.mjs"
import { storageFor } from "@/lib/projects/store.mjs"
import { getNode } from "@/lib/projects/threads.mjs"
import { adminOfMiniApp, adminSessionOfMiniApp } from "../../_libs/admin-only"

// 968-A3: the Mini App's matter chat — GET a page (`?chat=<id>&around=<message>…`), POST the person's words (`?chat=<id>`, body
// `{ text, branch?, replyTo? }`, or 968-D2's `{ state, branch, reason? }`; `?tiles=1&parent=` — the branches of a level). Locked like every Mini App door: the architect and this element's own admin; the author is the session's.
// 968-B3 (Roma 1209, 1265: the field on the matter's screen): the words may carry files (data: URLs of the library's field → «Хранилище»)
// and the model and effort the person chose; once kept, they go to the matter's OWN executor (`lib/matters/dispatch.mjs`, why `words`) —
// never to the face. The answer carries `run`: started · queued · { ok: false, reason } — the words are in the chat whatever happened.
// core step 993-11-2 (Roma 3499, the mock 3564–3567): GET `?chat=<id>&run=1` → `{ ok, run }` — what the matter's executor does at this
// minute (`runNow`: running with its act, queued, or not), for the chat's live bubble; asked by the open screen, never kept.
// core step 1016 (Roma 4778): a page that holds the morning question, or one dealt with (`metadata.settled`), says how the matter shows itself — `face: { title, picture, sign }`, for its small card.
export const dynamic = "force-dynamic"
const NO_STORE = { "Cache-Control": "no-store" }

export async function GET(req: NextRequest) {
  const who = await adminOfMiniApp(req)
  if (who !== 200) return NextResponse.json({ ok: false }, { status: who, headers: NO_STORE })
  if (req.nextUrl.searchParams.get("run") === "1") {
    const run = await runNow(req.nextUrl.searchParams.get("chat") ?? "")
    return NextResponse.json({ ok: run !== null, run }, { headers: NO_STORE })
  }
  const { status, body } = (await pageOf(chatSql, Object.fromEntries(req.nextUrl.searchParams))) as Page
  const small = body.messages?.some((m) => m.metadata?.settled || m.metadata?.review) ? await getNode(chatSql, body.chat).catch(() => null) : null
  const face = small ? (await facesOf(chatSql, [small], { root: elementDir(), href: req.nextUrl.pathname.split("/")[1] || "en" }))[small.id] : null
  return NextResponse.json({ ...body, ...(face ? { face } : {}) }, { status, headers: NO_STORE })
}

export async function POST(req: NextRequest) {
  const { status: who, session } = await adminSessionOfMiniApp(req)
  if (who !== 200 || !session) return NextResponse.json({ ok: false }, { status: who, headers: NO_STORE })
  const input = (await req.json().catch(() => null)) as Input | null
  const chat = req.nextUrl.searchParams.get("chat") ?? ""
  // 968-D2: `{ state, branch, reason? }` — the person closes or reopens a branch; otherwise their words
  if (input && "state" in input) {
    const { status, body } = await stateOf(chatSql, chat, input, session.userId)
    // core step 1011-5: what stands in the branch follows it — its events, its letters; the talk is kept whatever happens here
    if (status === 201) await branchMoved(chatSql, elementDir(), chat, { lang: personLang() }).catch((e: unknown) => console.error(`[engine] the branch ${String(input.branch)} moved, its events wait for the next fact: ${String((e as Error)?.message ?? e).slice(0, 200)}`))
    return NextResponse.json(body, { status, headers: NO_STORE })
  }
  const { status, body, files = [] } = (await inputOf(chatSql, chat, input, session.userId, { storage: storageFor(process.env) })) as Kept
  if (status !== 201) return NextResponse.json(body, { status, headers: NO_STORE })
  const model = typeof input?.model === "string" ? input.model : null
  const effort = typeof input?.effort === "string" ? input.effort : null
  const by = byOf(input?.by)
  // core step 993-10-6 (Roma 3494, 3496): the person's own model above the one that answered last — «⬆️» or the picker — is a raise,
  // kept for the model table (lib/matters/raises.mjs); a journal that cannot be written never stops the answer
  if (by === "person" && model) {
    const raise = raiseOf({ from: await lastRunModel(chatSql, chat).catch(() => null), to: model, effort })
    if (raise) keepRaise(process.env.SERVICE_DATA_DIR, chat, raise)
  }
  // the answer goes to the very person who wrote — the Telegram id of this screen's signed ticket, never «the first one admitted»
  const tg = personChat(readTicket(ticketOfCookie(req.headers.get("cookie")), (process.env.SETTINGS_SECRET ?? "").trim()))
  const said = typeof input?.text === "string" ? input.text.trim() : ""
  const branch = typeof input?.branch === "string" ? input.branch : null
  const text = wordsTask({ chat, message: String(body.id), text: said, files, branch, tg })
  // core step 1011-12 (Roma, Telegram 4370): «сотри это дело» and the «да» to its question — read by code before anybody else; the talk goes with the matter, so its last words are the door's answer
  if (said && !files.length && !branch) {
    const e = await eraseHeard(chatSql, elementDir(), { id: String(body.id), matter: chat, text: said, lang: personLang() })
    if (e) {
      if (e.erase !== "done") await saveMessage(chatSql, chat, { role: "assistant", parts: [{ type: "text", text: e.text }], metadata: { via: "node", author: "node" } })
      else sweepNow()
      return NextResponse.json({ ...body, erase: e.erase, text: e.text }, { status, headers: NO_STORE })
    }
  }
  // core step 1011-6: the engine asked something in this matter — these words are its answer; what it does not find in them goes on to the executor
  if (said && !files.length && !branch && (await asksNow(chatSql, chat).catch(() => false))) {
    await heard(chatSql, elementDir(), { id: String(body.id), matter: chat, text: said, lang: personLang(), live: true, talk: { text, model, effort, by, kind: "talk" } })
    turnNow()
    return NextResponse.json({ ...body, run: { ok: true, started: true } }, { status, headers: NO_STORE })
  }
  const run = await runMatter(chatSql, {
    chat,
    title: typeof input?.title === "string" ? input.title.slice(0, 160) : "",
    text,
    why: "words", model, effort, by,
    // core step 993-10 item 11 (Roma 3497, 3499): their own words and the lines before them — for the node's ears beside the run
    said, recent: await linesBefore(chatSql, chat, String(body.id), { branch }),
  })
  return NextResponse.json({ ...body, run }, { status, headers: NO_STORE })
}

type Input = { text?: unknown; branch?: unknown; replyTo?: unknown; state?: unknown; reason?: unknown; files?: unknown; title?: unknown; model?: unknown; effort?: unknown; by?: unknown }
type Page = { status: number; body: { chat?: string; messages?: { metadata?: Record<string, unknown> }[] } }
type Kept = { status: number; body: { ok: boolean; id?: string; error?: string }; files?: { filename?: string; mediaType: string }[] }
