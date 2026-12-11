// @api the element admin gets a design prototype screenshot for its preview
import { NextRequest, NextResponse } from "next/server"
import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { getSession } from "@/lib/auth/get-session"
import { fileWorkDir } from "@/lib/design/work-dir.mjs"
import { elementRoot } from "@/lib/page-tree"
import { prototypeDir } from "@/lib/prototypes"
import { PROTECTED_GROUP_ROLES } from "@/lib/roles"

// СНИМОК ПРОТОТИПА ДИЗАЙНА (узел, шаг 715; владелец 2026-11-10: «справа как раз поставь маленькое превью»). Снимки лежат в папке
// прототипа `prototypes/_pages/<id>/shots/{desktop,mobile}.png` — их кладёт агент элемента после генерации, ядро читает их с диска для
// карусели. Эта дверь отдаёт тот же файл списку прототипов элемента.
// 🔒 ТОТ ЖЕ ЗАМОК, ЧТО У ВЕТКИ «ПРОТОТИПЫ ДИЗАЙНА»: снимок показывает облик до его выбора. 950-2 (ядро): архитектор и свой админ элемента
// (`PROTECTED_GROUP_ROLES.admin`) — мастерская `design/` показывает снимки и ему.
// 🔒 ИМЯ ПРОВЕРЯЕТСЯ ДО ПУТИ (`prototypeDir`), вид — из двух слов; иначе 404.
// 950-8 (ядро): прототип ФАЙЛА проекта — данные, его снимки в рабочей папке данных элемента (`SERVICE_DATA_DIR/design/<id>/shots/`,
// `lib/design/work-dir.mjs`); папка прототипа облика сильнее.
export const dynamic = "force-dynamic"
const KINDS = new Set(["desktop", "mobile"])

export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const s = await getSession(req)
  if (!s) return NextResponse.json({ ok: false }, { status: 401 })
  if (!s.roles?.some((r) => (PROTECTED_GROUP_ROLES.admin as readonly string[]).includes(r))) return NextResponse.json({ ok: false }, { status: 403 })
  const { id } = await ctx.params
  const kind = req.nextUrl.searchParams.get("kind") ?? "desktop"
  const dir = prototypeDir(id)
  if (!dir || !KINDS.has(kind)) return NextResponse.json({ ok: false }, { status: 404 })
  for (const place of [dir, fileWorkDir(elementRoot(), id, process.env)]) {
    if (!place) continue
    try {
      const png = await readFile(join(place, "shots", `${kind}.png`))
      return new NextResponse(new Uint8Array(png), { headers: { "Content-Type": "image/png", "Cache-Control": "private, no-store" } })
    } catch { /* not here — the next place */ }
  }
  return NextResponse.json({ ok: false }, { status: 404 })
}
