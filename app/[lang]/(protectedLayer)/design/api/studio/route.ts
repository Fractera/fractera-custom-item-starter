// @api this element's design studio sets library prototypes and approve
import { NextRequest, NextResponse } from "next/server"
import { coreUrl } from "@/lib/a2a/log"
import { requireRoles } from "@/lib/auth/require-roles"
import { PROTECTED_GROUP_ROLES } from "@/lib/roles"
import { withFilePages, withFileTitles } from "../../_libs/file-pages"

// МАСТЕРСКАЯ ДИЗАЙНА СПРАШИВАЕТ ЯДРО (шаг ядра 950-2; Рома, Telegram 506, 530, 531). Выбор дизайна — данные этого элемента в его
// пространстве базы узла, их держит ядро (`/api/node/my-design`); дверь спрашивает его своим ключом (`SETTINGS_SECRET` = ключ элемента,
// 818-7c), и ядро открывает только своё. Цель — облик своего сайта (`site`) или файл проекта (`file:<id>`); заход — до пяти навыков, шестой
// получает 409 `limit-5` от самого ядра. GET — заход цели, его участники с прототипами и история; `?library=1&cursor=&limit=&q=` —
// библиотека по десять; `?targets=1` — все цели с заходами (950-3, «Дизайны проектов»). POST {act}: `star` {target, skill}, `unstar` {target, mark}, `next` {target} — агент строит ОДИН прототип,
// `approve` {target, prototype, why}. Только администратору элемента и архитектору — замок здесь, вывеска в layout.tsx.
// 950-8: у файла проекта ядро знает только id артефакта, в который превратился прототип; имя файла и адреса его страниц дверь берёт из
// СВОЕГО дерева проектов (`_libs/file-pages.ts`). Отчёт «made» шлёт ядру сам скрипт агента (`npm run prototype -- done`) своим ключом —
// через эту дверь его не прислать: её действия — только четыре нажатия человека.
export const dynamic = "force-dynamic"

const NO_STORE = { "Cache-Control": "no-store" }
const ACTS = new Set(["star", "unstar", "next", "approve"])
const QUERY = ["target", "library", "cursor", "limit", "q", "targets"] as const
const LANG = /^[a-z]{2}$/
type Answer = { status: number; body: Record<string, unknown> }

async function core(method: "GET" | "POST", query: string, body?: unknown): Promise<Answer> {
  const url = coreUrl()
  const key = process.env.SETTINGS_SECRET?.trim()
  if (!url || !key) return { status: 503, body: { ok: false, reason: "no-core" } }
  try {
    const r = await fetch(`${url}/api/node/my-design${query}`, { method, headers: { "x-node-key": key, ...(body ? { "content-type": "application/json" } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}), cache: "no-store", signal: AbortSignal.timeout(30_000) })
    const b = (await r.json().catch(() => null)) as Record<string, unknown> | null
    return { status: r.status, body: b ?? { ok: false, reason: `core-${r.status}` } }
  } catch {
    return { status: 502, body: { ok: false, reason: "core-silent" } }
  }
}

/** A set's answer gets its file's names and pages from this element's own tree; a list of targets — each file's title. */
async function named(lang: string, a: Answer): Promise<NextResponse> {
  let body = a.body
  try {
    if (a.status === 200 && body.ok && Array.isArray(body.targets)) body = { ...body, targets: await withFileTitles(lang, body.targets) }
    else if (a.status === 200 && body.ok && Array.isArray(body.members)) body = await withFilePages(lang, body)
  } catch { /* the tree did not answer: the core's answer as it is, without the pages */ }
  return NextResponse.json(body, { status: a.status, headers: NO_STORE })
}

const langOf = async (ctx: { params: Promise<{ lang: string }> }) => {
  const { lang } = await ctx.params
  return LANG.test(lang) ? lang : "en"
}

export async function GET(req: NextRequest, ctx: { params: Promise<{ lang: string }> }) {
  const denied = await requireRoles(req, PROTECTED_GROUP_ROLES.admin)
  if (denied) return denied
  const q = new URLSearchParams()
  for (const name of QUERY) {
    const v = req.nextUrl.searchParams.get(name)
    if (v !== null) q.set(name, v.slice(0, 300))
  }
  return named(await langOf(ctx), await core("GET", q.size ? `?${q.toString()}` : ""))
}

export async function POST(req: NextRequest, ctx: { params: Promise<{ lang: string }> }) {
  const denied = await requireRoles(req, PROTECTED_GROUP_ROLES.admin)
  if (denied) return denied
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null
  const act = typeof b?.act === "string" && ACTS.has(b.act) ? b.act : ""
  if (!b || !act) return NextResponse.json({ ok: false, reason: "bad-act" }, { status: 400, headers: NO_STORE })
  // only what the core reads, never an element id: the core names this element by its key
  const pick = (k: string) => (b[k] === undefined ? {} : { [k]: b[k] })
  return named(await langOf(ctx), await core("POST", "", { act, ...pick("target"), ...pick("skill"), ...pick("mark"), ...pick("prototype"), ...pick("why") }))
}
