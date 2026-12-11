// @api this element's design studio sets library prototypes and approve
import { NextRequest, NextResponse } from "next/server"
import { coreUrl } from "@/lib/a2a/log"
import { requireRoles } from "@/lib/auth/require-roles"
import { PROTECTED_GROUP_ROLES } from "@/lib/roles"

// МАСТЕРСКАЯ ДИЗАЙНА СПРАШИВАЕТ ЯДРО (шаг ядра 950-2; Рома, Telegram 506, 530, 531). Выбор дизайна — данные этого элемента в его
// пространстве базы узла, их держит ядро (`/api/node/my-design`); дверь спрашивает его своим ключом (`SETTINGS_SECRET` = ключ элемента,
// 818-7c), и ядро открывает только своё. Цель — облик своего сайта (`site`) или файл проекта (`file:<id>`); заход — до пяти навыков, шестой
// получает 409 `limit-5` от самого ядра. GET — заход цели, его участники с прототипами и история; `?library=1&cursor=&limit=&q=` —
// библиотека по десять; `?targets=1` — все цели с заходами (950-3, «Дизайны проектов»). POST {act}: `star` {target, skill}, `unstar` {target, mark}, `next` {target} — агент строит ОДИН прототип,
// `approve` {target, prototype, why}. Только администратору элемента и архитектору — замок здесь, вывеска в layout.tsx.
export const dynamic = "force-dynamic"

const NO_STORE = { "Cache-Control": "no-store" }
const ACTS = new Set(["star", "unstar", "next", "approve"])
const QUERY = ["target", "library", "cursor", "limit", "q", "targets"] as const

async function core(method: "GET" | "POST", query: string, body?: unknown) {
  const url = coreUrl()
  const key = process.env.SETTINGS_SECRET?.trim()
  if (!url || !key) return NextResponse.json({ ok: false, reason: "no-core" }, { status: 503, headers: NO_STORE })
  try {
    const r = await fetch(`${url}/api/node/my-design${query}`, { method, headers: { "x-node-key": key, ...(body ? { "content-type": "application/json" } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}), cache: "no-store", signal: AbortSignal.timeout(30_000) })
    const b = (await r.json().catch(() => null)) as Record<string, unknown> | null
    return NextResponse.json(b ?? { ok: false, reason: `core-${r.status}` }, { status: r.status, headers: NO_STORE })
  } catch {
    return NextResponse.json({ ok: false, reason: "core-silent" }, { status: 502, headers: NO_STORE })
  }
}

export async function GET(req: NextRequest) {
  const denied = await requireRoles(req, PROTECTED_GROUP_ROLES.admin)
  if (denied) return denied
  const q = new URLSearchParams()
  for (const name of QUERY) {
    const v = req.nextUrl.searchParams.get(name)
    if (v !== null) q.set(name, v.slice(0, 300))
  }
  return core("GET", q.size ? `?${q.toString()}` : "")
}

export async function POST(req: NextRequest) {
  const denied = await requireRoles(req, PROTECTED_GROUP_ROLES.admin)
  if (denied) return denied
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null
  const act = typeof b?.act === "string" && ACTS.has(b.act) ? b.act : ""
  if (!b || !act) return NextResponse.json({ ok: false, reason: "bad-act" }, { status: 400, headers: NO_STORE })
  // only what the core reads, never an element id: the core names this element by its key
  const pick = (k: string) => (b[k] === undefined ? {} : { [k]: b[k] })
  return core("POST", "", { act, ...pick("target"), ...pick("skill"), ...pick("mark"), ...pick("prototype"), ...pick("why") })
}
