// @api the next contact of a matter — the Mini App's «Другое время» moves its minute, «Не напоминать» makes the matter quiet
import { NextRequest, NextResponse } from "next/server"
import { elementDirOf } from "@/lib/cron/pen.mjs"
import { saidNow } from "@/lib/day/say.mjs"
import { db } from "@/lib/db"
import { closeFile, moveNext, NextRefused, quietFile } from "@/lib/projects/next.mjs"
import { selfId, settleCore } from "@/lib/projects/ask.mjs"
import { settleQuestion } from "@/lib/projects/review.mjs"
import { isId } from "@/lib/projects/threads.mjs"
import { adminOfMiniApp } from "../../_libs/admin-only"
import { personOf } from "../../_libs/person"

// THE NEXT CONTACT'S ONE DOOR (node step 917-8; the matter card Roma approved, Telegram 4004, its look asked again in 4056). The two
// buttons of the card on top of a matter's timeline press here; the rule is the same as the agent's command (lib/projects/next.mjs):
//   POST { file, do: "move", when, said }  → { ok, moved, at, ask? }   another minute (unix seconds, the person's choice in their own clock);
//                                                                  `said` — the step the matter keeps of it, in the person's words; `ask` (1009) — they
//                                                                  do not make it at that minute: the window `tg/day/<ask>` has the hours that fit
//   POST { file, do: "quiet", said }       → { ok, off }         «Не напоминать»: every entry of the matter off, it waits, quiet
//   POST { file, do: "close", said }       → { ok, off }         990-2: «Закрыть» from the secretary's question — the matter done
//   `review: "<notice id>"` with close or move (990-3): the press came from that question's matter — the core is asked to rewrite its card now;
//   `outcome` beside it (993-11-4): the words the question kept in the matter's own chat becomes, in the person's language and clock
// Refusals: 400 a bad body · 404 no such file · 409 a closed file or a minute behind or beyond two years (`error` names it).
// Locked like every door of the Mini App; never cached — the person's own matters.
export const dynamic = "force-dynamic"

const NO_STORE = { "Cache-Control": "no-store" }
const answer = (body: object, status = 200) => NextResponse.json(body, { status, headers: NO_STORE })
type Row = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any
const sql = async (text: string, params: unknown[] = []): Promise<Row[]> =>
  /^\s*(select|with|pragma)\b/i.test(text) ? ((await db.prepare(text).all(...params)) as Row[]) : (await db.prepare(text).run(...params), [])

export async function POST(req: NextRequest) {
  const who = await adminOfMiniApp(req)
  if (who !== 200) return answer({ ok: false }, who)
  let b: { file?: unknown; do?: unknown; when?: unknown; said?: unknown; review?: unknown; outcome?: unknown }
  try { b = await req.json() } catch { return answer({ ok: false, error: "bad-body" }, 400) }
  if (!isId(b.file)) return answer({ ok: false, error: "bad-file" }, 400)
  const file = b.file as string
  const said = typeof b.said === "string" ? b.said.replace(/\s+/g, " ").trim().slice(0, 200) : ""
  try {
    if (b.do === "quiet") {
      // the step kept without words is in the person's language — the door's own address says it (/<lang>/tg/api/next)
      const r = await quietFile(sql, elementDirOf(), file, said, new Date(), req.nextUrl.pathname.split("/")[1] ?? "en")
      return answer({ ok: true, off: r.off.length })
    }
    // 990-3: after a decision from the secretary's question, its card is rewritten at once (best effort — the follow does it later anyway)
    const review = typeof b.review === "string" ? b.review : null
    const settle = async () => {
      if (!review) return
      // 993-11-4: the matter's own chat first — it is here; the core's card in the bot's chat after it
      await settleQuestion(sql, { notice: review, file, text: b.outcome }).catch((err: unknown) => console.error("[tg] the question in the matter's chat is not settled:", err))
      await settleCore({ from: selfId(elementDirOf()), notice: review })
    }
    if (b.do === "close") {
      const r = await closeFile(sql, elementDirOf(), file, said)
      await settle()
      return answer({ ok: true, off: r.off.length })
    }
    if (b.do === "move") {
      if (typeof b.when !== "number" || !Number.isFinite(b.when)) return answer({ ok: false, error: "bad-when" }, 400)
      const r = await moveNext(sql, elementDirOf(), file, Math.floor(b.when), said)
      await settle()
      const day = await saidNow([sql, elementDirOf(), r.entry.id, { lang: req.nextUrl.pathname.split("/")[1] ?? "en", person: personOf(req) }])
      return answer({ ok: true, moved: r.moved, at: `${r.entry.start} ${r.entry.time}`, ...(day?.alarm ? { ask: day.ask } : {}) })
    }
    return answer({ ok: false, error: "bad-do" }, 400)
  } catch (err) {
    if (err instanceof NextRefused) return answer({ ok: false, error: err.code }, err.code === "no-file" ? 404 : 409)
    console.error("[tg] the next contact did not change:", err)
    return answer({ ok: false, error: "failed" }, 500)
  }
}
