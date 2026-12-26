// @api what waits for the person: the questions about their matters nobody answered and the letters somebody waits for
import { NextRequest, NextResponse } from "next/server"
import { adminOfMiniApp } from "../../_libs/admin-only"
import { waitsFor } from "../../_libs/waits"

// «ЖДУТ ВАС» (core step 1015, the agreed screens 1–3; Roma, 2026-12-26, Telegram 4761, 4768, 4776). The home's card and the feed it opens read this one door, so they never count differently.
//   GET → { ok, matters: [{ id, matter, title, text, at, href, day, icon, tone, cover }], letters: [{ id, who, address, line, topic, state, term, at }] | null, more }
// `letters` null — the mail did not answer within three seconds; `more` — how many wait beyond the ones given; no such element, no box, or the mail is turned off — an empty list. 503 — the matters were not read.
// Nothing is kept and nothing is written; no model; read at the opening of a screen, never on a timer; locked as every door of the Mini App, never cached — the person's own matters and letters.
export const dynamic = "force-dynamic"

const say = (body: object, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } })

export async function GET(req: NextRequest) {
  const who = await adminOfMiniApp(req)
  if (who !== 200) return say({ ok: false }, who)
  try {
    return say({ ok: true, ...(await waitsFor(req.nextUrl.pathname.split("/")[1] || "en")) })
  } catch (err) {
    console.error("[tg] what waits for the person was not read:", err)
    return say({ ok: false, error: "no-data" }, 503)
  }
}
