// @api show and act on this element's GitHub and deploy from its Mini App
import { NextRequest, NextResponse } from "next/server"
import { coreUrl } from "@/lib/a2a/log"
import { adminOfMiniApp } from "../../_libs/admin-only"

// GITHUB И РАЗВЁРТЫВАНИЕ В MINI APP (шаг ядра 929; Рома, Telegram 4517; макеты утверждены на карточке b9a43714). Дверь спрашивает ядро своим
// ключом (`/api/node/my-build`): GET — репозиторий и что на сайте, что ждёт, прежние версии; POST {act} — отправить, забрать, подключить,
// выкатить, откатить {commit}, `key` {lang} — адрес защищённой формы своего ключа GitHub (шаг ядра 938-5). Только администратору элемента и
// архитектору.
export const dynamic = "force-dynamic"

const NO_STORE = { "Cache-Control": "no-store" }

async function core(method: "GET" | "POST", body?: unknown) {
  const url = coreUrl()
  const key = process.env.SETTINGS_SECRET?.trim()
  if (!url || !key) return NextResponse.json({ ok: false, reason: "no-core" }, { status: 503, headers: NO_STORE })
  try {
    const r = await fetch(`${url}/api/node/my-build`, { method, headers: { "x-node-key": key, ...(body ? { "content-type": "application/json" } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}), cache: "no-store", signal: AbortSignal.timeout(30_000) })
    const b = (await r.json().catch(() => null)) as Record<string, unknown> | null
    return NextResponse.json(b ?? { ok: false, reason: `core-${r.status}` }, { status: r.status, headers: NO_STORE })
  } catch {
    return NextResponse.json({ ok: false, reason: "core-silent" }, { status: 502, headers: NO_STORE })
  }
}

export async function GET(req: NextRequest) {
  const who = await adminOfMiniApp(req)
  if (who !== 200) return NextResponse.json({ ok: false }, { status: who, headers: NO_STORE })
  return core("GET")
}

export async function POST(req: NextRequest) {
  const who = await adminOfMiniApp(req)
  if (who !== 200) return NextResponse.json({ ok: false }, { status: who, headers: NO_STORE })
  const b = (await req.json().catch(() => null)) as { act?: unknown; commit?: unknown; lang?: unknown } | null
  const act = typeof b?.act === "string" && ["push", "pull", "connect", "deploy", "rollback", "key"].includes(b.act) ? b.act : ""
  if (!act) return NextResponse.json({ ok: false, reason: "bad-act" }, { status: 400, headers: NO_STORE })
  return core("POST", { act, lang: b?.lang === "en" ? "en" : "ru", ...(act === "rollback" && typeof b?.commit === "string" ? { commit: b.commit } : {}) })
}
