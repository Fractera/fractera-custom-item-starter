// @api list this element's declared keys and open the core's key form
import { NextRequest, NextResponse } from "next/server"
import { coreUrl } from "@/lib/a2a/log"
import { adminOfMiniApp } from "../../_libs/admin-only"

// КЛЮЧИ ЭЛЕМЕНТА В MINI APP (шаг ядра 927; Roma, Telegram 4483: «…в елемента такого нет и ввод ключа только через сайт. Нужно сделать»).
// Дверь спрашивает ядро своим ключом (`/api/node/my-keys`): GET — сторонние ключи, объявленные в `.env.example` (`# kind: foreign`), задан
// ли каждый и хвост из 4 знаков; POST {name} — своя карточка ключа и одноразовый адрес защищённой формы ядра. Значение ключа через эту
// дверь не проходит никогда.
export const dynamic = "force-dynamic"

const NO_STORE = { "Cache-Control": "no-store" }

async function core(method: "GET" | "POST", body?: unknown) {
  const url = coreUrl()
  const key = process.env.SETTINGS_SECRET?.trim()
  if (!url || !key) return NextResponse.json({ ok: false, reason: "no-core" }, { status: 503, headers: NO_STORE })
  try {
    const r = await fetch(`${url}/api/node/my-keys`, { method, headers: { "x-node-key": key, ...(body ? { "content-type": "application/json" } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}), cache: "no-store", signal: AbortSignal.timeout(10_000) })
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
  const b = (await req.json().catch(() => null)) as { name?: unknown; lang?: unknown } | null
  return core("POST", { name: typeof b?.name === "string" ? b.name : "", lang: b?.lang === "en" ? "en" : "ru" })
}
