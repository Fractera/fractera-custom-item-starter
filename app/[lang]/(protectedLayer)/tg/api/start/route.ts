// @api the Mini App's start parameter — a link t.me/<bot>?startapp=f_<file> or p_<proposal> opens that very matter
import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { startTarget } from "@/lib/projects/start.mjs"
import { adminOfMiniApp } from "../../_libs/admin-only"

// THE START OF A LINK (core step 974-2; Roma, Telegram 1531). The home of the Mini App sends `tgWebAppStartParam` here (`proxy.ts`
// startOf): `GET ?p=<the parameter>&base=<the language prefix>` → a redirect to the matter's page or the proposal's start window, the
// home when nothing fits. Locked like every door of the Mini App (its admin and the architect); never cached — the person's own matters.
export const dynamic = "force-dynamic"

type Row = Record<string, unknown>
const sql = async (text: string, params: unknown[] = []): Promise<Row[]> =>
  /^\s*(select|with|pragma)\b/i.test(text) ? ((await db.prepare(text).all(...params)) as Row[]) : (await db.prepare(text).run(...params), [])

export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get("base") ?? ""
  const base = /^(?:\/[a-z]{2})?$/.test(raw) ? raw : ""
  const to = req.nextUrl.clone()
  to.search = ""
  to.pathname = `${base}/tg`
  if ((await adminOfMiniApp(req)) !== 200) return NextResponse.redirect(to, { headers: { "Cache-Control": "no-store" } })
  const target = await startTarget(sql, req.nextUrl.searchParams.get("p"), base).catch(() => null)
  if (target) to.pathname = target
  return NextResponse.redirect(to, { headers: { "Cache-Control": "no-store" } })
}
