// @api show and change this element's address from its Mini App
import { NextRequest, NextResponse } from "next/server"
import { coreUrl } from "@/lib/a2a/log"
import { adminOfMiniApp } from "../../_libs/admin-only"

// «ДОМЕН» В MINI APP (шаг ядра 951-4; Рома, Telegram 623; макеты утверждены в 628). Дверь спрашивает ядро своим ключом
// (`/api/node/my-domain`): GET — где сайт открывается, можно ли сменить имя и какие домены узла свободны; `?name=` — свободно ли имя; POST
// {act} — `rename` {name}, `attach` {name}, `detach`. Только администратору элемента и архитектору; id никогда не передаётся — элемент
// называет его ключ.
export const dynamic = "force-dynamic"

const NO_STORE = { "Cache-Control": "no-store" }

async function core(method: "GET" | "POST", query = "", body?: unknown) {
  const url = coreUrl()
  const key = process.env.SETTINGS_SECRET?.trim()
  if (!url || !key) return NextResponse.json({ ok: false, reason: "no-core" }, { status: 503, headers: NO_STORE })
  try {
    const r = await fetch(`${url}/api/node/my-domain${query}`, { method, headers: { "x-node-key": key, ...(body ? { "content-type": "application/json" } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}), cache: "no-store", signal: AbortSignal.timeout(60_000) })
    const b = (await r.json().catch(() => null)) as Record<string, unknown> | null
    return NextResponse.json(b ?? { ok: false, reason: `core-${r.status}` }, { status: r.status, headers: NO_STORE })
  } catch {
    return NextResponse.json({ ok: false, reason: "core-silent" }, { status: 502, headers: NO_STORE })
  }
}

export async function GET(req: NextRequest) {
  const who = await adminOfMiniApp(req)
  if (who !== 200) return NextResponse.json({ ok: false }, { status: who, headers: NO_STORE })
  const name = req.nextUrl.searchParams.get("name")
  return core("GET", name === null ? "" : `?name=${encodeURIComponent(name.slice(0, 64))}`)
}

export async function POST(req: NextRequest) {
  const who = await adminOfMiniApp(req)
  if (who !== 200) return NextResponse.json({ ok: false }, { status: who, headers: NO_STORE })
  const b = (await req.json().catch(() => null)) as { act?: unknown; name?: unknown } | null
  const act = typeof b?.act === "string" && ["rename", "attach", "detach"].includes(b.act) ? b.act : ""
  if (!act) return NextResponse.json({ ok: false, reason: "bad-act" }, { status: 400, headers: NO_STORE })
  return core("POST", "", { act, name: typeof b?.name === "string" ? b.name.slice(0, 253) : "" })
}
