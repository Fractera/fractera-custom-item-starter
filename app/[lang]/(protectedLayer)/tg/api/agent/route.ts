// @api the element's own agent card, limits, model switch and its own cards for its Mini App
import { NextRequest, NextResponse } from "next/server"
import { coreUrl } from "@/lib/a2a/log"
import { adminOfMiniApp, viewerOfMiniApp } from "../../_libs/admin-only"

// СВОЙ АГЕНТ В MINI APP (шаг узла 821; макет v2 владельца — «идеально», Telegram 438): карточка агента этого элемента — работает,
// ждёт или спит, модель и усилие, своя подписка или узла, бот — и заполнение его окна контекста. Островок главной и экрана «Элемент»
// спрашивает здесь; дверь спрашивает ядро своим ключом (`GET /api/node/my-agent`) — ядро отвечает только о самом элементе.
export const dynamic = "force-dynamic"

const NO_STORE = { "Cache-Control": "no-store" }

export async function GET(req: NextRequest, { params }: { params: Promise<{ lang: string }> }) {
  const who = await adminOfMiniApp(req)
  if (who !== 200) return NextResponse.json({ ok: false }, { status: who, headers: NO_STORE })
  const core = coreUrl()
  const key = process.env.SETTINGS_SECRET?.trim()
  if (!core || !key) return NextResponse.json({ ok: false, reason: "no-core" }, { status: 503, headers: NO_STORE })
  try {
    const { lang } = await params
    // core step 993-11-5: the node's question about this element's terminal — asked for and pressed only when the signed viewer is the architect
    const viewer = await viewerOfMiniApp(req)
    const r = await fetch(`${core}/api/node/my-agent?lang=${lang === "ru" ? "ru" : "en"}${viewer === "architect" ? "&questions=1" : ""}`, { headers: { "x-node-key": key }, cache: "no-store", signal: AbortSignal.timeout(8_000) })
    const b = (await r.json().catch(() => null)) as { ok?: boolean; reason?: string; agent?: unknown; live?: boolean; context?: unknown; limits?: unknown; asks?: unknown; notices?: unknown; natives?: unknown } | null
    if (!r.ok || !b?.ok) return NextResponse.json({ ok: false, reason: b?.reason ?? `core-${r.status}` }, { status: 502, headers: NO_STORE })
    return NextResponse.json({ ok: true, viewer, agent: b.agent, live: b.live === true, context: b.context ?? null, limits: b.limits ?? null, asks: b.asks ?? [], notices: b.notices ?? [], natives: b.natives ?? [] }, { headers: NO_STORE })
  } catch {
    return NextResponse.json({ ok: false, reason: "core-silent" }, { status: 502, headers: NO_STORE })
  }
}

// 840-4 (the owner, Telegram 954: «выбор модели … тоже появится»): the Mini App switches this element's OWN agent — Opus with its effort,
// Sonnet or Haiku; the core checks the choice and switches when the current turn ends (`POST /api/node/my-agent`, this element's key only).
export async function POST(req: NextRequest) {
  const who = await adminOfMiniApp(req)
  if (who !== 200) return NextResponse.json({ ok: false }, { status: who, headers: NO_STORE })
  const core = coreUrl()
  const key = process.env.SETTINGS_SECRET?.trim()
  if (!core || !key) return NextResponse.json({ ok: false, reason: "no-core" }, { status: 503, headers: NO_STORE })
  const body = (await req.json().catch(() => null)) as { model?: unknown; effort?: unknown; act?: unknown; id?: unknown; lang?: unknown; reply?: unknown; file?: unknown; name?: unknown; option?: unknown } | null
  // 893-9 (core step; the owner of the node, 2026-12-02: «задача не может быть оценена как завершенное если она не имеет те же самые
  // инструменты для кастомных элементов»): a card's act — «Я выполнил — проверить» (done), «Понятно» (seen), the key's secure form (entry);
  // the core acts only on THIS element's own cards (its key names it); 918-8: the card's standard form rides along — the comment
  // (`reply`) with «done», a file (`file`, base64 ≤ 7 MB) or its removal (`name`)
  if (typeof body?.act === "string") {
    try {
      const r = await fetch(`${core}/api/node/my-agent`, { method: "POST", headers: { "x-node-key": key, "content-type": "application/json" }, body: JSON.stringify({ act: body.act, id: body.id, lang: body.lang, reply: body.reply, option: body.option, file: body.file, name: body.name , architect: (await viewerOfMiniApp(req)) === "architect" }), cache: "no-store", signal: AbortSignal.timeout(15_000) })
      const b = (await r.json().catch(() => null)) as Record<string, unknown> | null
      return NextResponse.json(b ?? { ok: false, reason: `core-${r.status}` }, { status: r.status, headers: NO_STORE })
    } catch {
      return NextResponse.json({ ok: false, reason: "core-silent" }, { status: 502, headers: NO_STORE })
    }
  }
  try {
    const r = await fetch(`${core}/api/node/my-agent`, {
      method: "POST",
      headers: { "x-node-key": key, "content-type": "application/json" },
      body: JSON.stringify({ model: body?.model, effort: body?.effort }),
      cache: "no-store",
      signal: AbortSignal.timeout(8_000),
    })
    const b = (await r.json().catch(() => null)) as { ok?: boolean; reason?: string; model?: string; effort?: string } | null
    return NextResponse.json(b?.ok ? { ok: true, model: b.model, effort: b.effort } : { ok: false, reason: b?.reason ?? `core-${r.status}` }, { status: b?.ok ? 200 : r.status === 409 ? 409 : 502, headers: NO_STORE })
  } catch {
    return NextResponse.json({ ok: false, reason: "core-silent" }, { status: 502, headers: NO_STORE })
  }
}
