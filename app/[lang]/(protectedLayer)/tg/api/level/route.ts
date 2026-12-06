// @api one level of the Mini App's Projects tree — its three numbers and rows, or a file with its steps; POST adds a folder or a chat
import { after, NextRequest, NextResponse } from "next/server"
import { isId, projectOf } from "@/lib/projects/threads.mjs"
import raw from "../../_data/projects.json"
import { adminOfMiniApp } from "../../_libs/admin-only"
import { addNode, artifactFor, fileOf, groupsNumbers, levelOf, mirrorNow, nodeHead, placesMarks, SORTS, type Sort } from "../../_libs/threads"
import { readItems, treeDir } from "../../_libs/projects-catalog.mjs"
import { elementRoot } from "@/lib/page-tree"

// THE TREE'S ONE DOOR (node step 912-2; Roma, Telegram 3614: «Все позиции динамические будут требовать обращения к инструментам которые
// будут их подгружать … вместо цифр вращаются индикаторы загрузки до сих пор данные не будут получены»). Every screen of Projects draws
// its shell at once and its island asks here:
//   GET ?at=<section or group>                  → { numbers, marks }           the three numbers over everything below; 916: the status
//                                                marks of its rows (a section — each group, a group — each item, by its slug)
//   GET ?at=projects                            → { marks }                    916: the home screen — the marks of every group
//   GET ?at=<group>/<item>[/<folder id>]&sort=fresh|active|urgent&offset=N → { numbers (the first page), rows, total, next } — ten rows
//                                                a page, sorted here (Roma 3635: «ленивая загрузка например по 10 записей»)
//   GET ?at=<group>/<item>/<file id>            → { numbers, file, artifacts, steps }  a file, its artifacts (912-7), its steps
//   GET ?at=<group>/<item>/<file id>/<artifact> → { artifact }                 912-7: an artifact with its body, for its page
//   POST { at: "<group>/<item>[/<folder id>]", kind: "folder" | "file", title } → { ok, id, href } — «＋ Добавить» on any level
// Locked like every door of the Mini App (the admin role and the architect); never cached — the person's own work.
export const dynamic = "force-dynamic"

const NO_STORE = { "Cache-Control": "no-store" }
const LANG = /^[a-z]{2}$/
const SLUG = /^[a-z0-9][a-z0-9-]{0,60}$/
const SECTIONS = (raw as unknown as { sections: { slug: string; groups: { slug: string }[] }[] }).sections
const answer = (body: object, status = 200) => NextResponse.json(body, { status, headers: NO_STORE })

export async function GET(req: NextRequest) {
  const who = await adminOfMiniApp(req)
  if (who !== 200) return answer({ ok: false }, who)
  const parts = String(req.nextUrl.searchParams.get("at") ?? "").split("/")
  const asked = req.nextUrl.searchParams.get("sort") as Sort | null
  const page = { sort: asked && SORTS.includes(asked) ? asked : "fresh" as Sort, offset: Math.max(0, Math.min(100_000, Number(req.nextUrl.searchParams.get("offset")) || 0)) }
  try {
    if (parts.length === 1 && parts[0] === "projects") return answer({ ok: true, marks: await placesMarks(SECTIONS.flatMap((s) => s.groups.map((g) => g.slug))) })
    if (parts.length === 1 && SLUG.test(parts[0])) {
      const section = SECTIONS.find((s) => s.slug === parts[0])
      const holder = section ? null : SECTIONS.find((s) => s.groups.some((g) => g.slug === parts[0]))
      const groups = section ? section.groups.map((g) => g.slug) : holder ? [parts[0]] : null
      if (!groups) return answer({ ok: false, error: "no-place" }, 404)
      // a section's rows are its groups; a group's rows are its items, keyed by the item's own slug
      const rows = section ? groups : (readItems(treeDir(elementRoot()), holder!.slug, parts[0]) as { slug: string }[]).map((it) => `${parts[0]}/${it.slug}`)
      const marks = Object.fromEntries(Object.entries(await placesMarks(rows)).map(([k, v]) => [k.split("/").pop() as string, v]))
      return answer({ ok: true, numbers: await groupsNumbers(groups), marks })
    }
    const project = projectOf(parts.slice(0, 2).join("/"))
    if (!project || parts.length > 4) return answer({ ok: false, error: "bad-at" }, 400)
    if (parts.length === 2) return answer({ ok: true, ...(await levelOf(project, null, page)) })
    if (!isId(parts[2])) return answer({ ok: false, error: "bad-at" }, 400)
    if (parts.length === 4) {
      const artifact = isId(parts[3]) ? await artifactFor(project, parts[2], parts[3]) : null
      return artifact ? answer({ ok: true, artifact }) : answer({ ok: false, error: "no-artifact" }, 404)
    }
    const head = await nodeHead(project, parts[2])
    if (!head) return answer({ ok: false, error: "no-node" }, 404)
    if (head.kind === "folder") return answer({ ok: true, ...(await levelOf(project, head.id, page)) })
    return answer({ ok: true, ...(await fileOf(project, head.id)) })
  } catch (err) {
    console.error("[tg] the level", parts.join("/"), "is not read:", err)
    return answer({ ok: false, error: "no-data" }, 503)
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ lang: string }> }) {
  const who = await adminOfMiniApp(req)
  if (who !== 200) return answer({ ok: false }, who)
  const { lang } = await params
  if (!LANG.test(lang)) return answer({ ok: false, error: "bad-lang" }, 400)
  let body: { at?: unknown; kind?: unknown; title?: unknown }
  try { body = await req.json() } catch { return answer({ ok: false, error: "bad-body" }, 400) }
  const parts = String(body.at ?? "").split("/")
  const project = projectOf(parts.slice(0, 2).join("/"))
  const parent = parts[2] ?? null
  const kind = body.kind === "folder" || body.kind === "file" ? body.kind : null
  const title = typeof body.title === "string" ? body.title.trim() : ""
  if (!project || parts.length > 3 || (parent && !isId(parent)) || !kind) return answer({ ok: false, error: "bad-at" }, 400)
  if (!title || [...title].length > 120) return answer({ ok: false, error: title ? "title-long" : "no-title" }, 400)
  try {
    const r = await addNode({ project, parent, kind, title })
    after(async () => { try { await mirrorNow() } catch (err) { console.error("[tg] the graph mirror is owed:", err) } })
    return answer({ ok: true, id: r.id, href: `/${lang}/tg/projects/${project}/${r.id}` })
  } catch (err) {
    const why = String((err as Error)?.message ?? err)
    return answer({ ok: false, error: /no folder|not a folder|lives under/.test(why) ? "no-folder" : "failed" }, /no folder|not a folder|lives under/.test(why) ? 404 : 500)
  }
}
