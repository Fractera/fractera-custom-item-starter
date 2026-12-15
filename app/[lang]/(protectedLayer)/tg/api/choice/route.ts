// @api a matter's start choice — the one-message window of the Mini App reads the matter retold and its three choices
import { NextRequest, NextResponse } from "next/server"
import { adminOfMiniApp } from "../../_libs/admin-only"
import { projectPlace } from "../../_libs/projects"
import { choiceFor } from "../../_libs/threads"
import { isId } from "@/lib/projects/threads.mjs"

// THE START CHOICE'S DOOR (node step 972; Roma, Telegram 1437, 1446, 1456). The window `tg/choice/<id>` draws its shell at once and asks
// here:
//   GET ?file=<id> → { ok, matter: { id, title, place, href, retold, recommend, chosen } }  place — «group › item» in this language; href —
//                    the matter's own screen (where «Обсудить» leads); chosen — the person's press, null while it is still theirs
// Refusals: 400 a bad id · 404 no such file, or no choice asked for it (the window says «нет такого дела»).
// Locked like every door of the Mini App (the admin role and the architect); never cached — the person's own matters.
export const dynamic = "force-dynamic"

const NO_STORE = { "Cache-Control": "no-store" }
const LANG = /^[a-z]{2}$/
const answer = (body: object, status = 200) => NextResponse.json(body, { status, headers: NO_STORE })

export async function GET(req: NextRequest, { params }: { params: Promise<{ lang: string }> }) {
  const who = await adminOfMiniApp(req)
  if (who !== 200) return answer({ ok: false }, who)
  const { lang: asked } = await params
  const lang = LANG.test(asked) ? asked : "en"
  const file = String(req.nextUrl.searchParams.get("file") ?? "")
  if (!isId(file)) return answer({ ok: false, error: "bad-file" }, 400)
  try {
    const c = await choiceFor(file)
    if (!c) return answer({ ok: false, error: "no-file" }, 404)
    const place = projectPlace(`projects/${c.project}/${c.id}`, lang)
    const where = place && "item" in place ? `${place.group.title} › ${place.item.title}` : c.project.replace("/", " › ")
    const href = place && "item" in place ? `${place.item.href}/${c.id}` : `/${lang}/tg/projects/${c.project}/${c.id}`
    return answer({ ok: true, matter: { id: c.id, title: c.title, place: where, href, retold: c.retold, recommend: c.recommend, chosen: c.chosen } })
  } catch (err) {
    console.error("[tg] the start choice is not read:", err)
    return answer({ ok: false, error: "failed" }, 500)
  }
}
