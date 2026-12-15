// @api one level of the Mini App's Projects tree — its three numbers and rows, or a file with its steps; POST adds a folder or a chat
import { after, NextRequest, NextResponse } from "next/server"
import { openToSearch } from "@/lib/artifacts/public"
import { isId, projectOf } from "@/lib/projects/threads.mjs"
import raw from "../../_data/projects.json"
import { adminOfMiniApp } from "../../_libs/admin-only"
import { pointOf } from "@/lib/projects/places.mjs"
import { addNode, artifactFor, fileOf, groupsNumbers, levelOf, mirrorNow, type Near, nodeHead, placesStats, SORTS, type Sort } from "../../_libs/threads"
import { readItems, treeDir } from "../../_libs/projects-catalog.mjs"
import { DEFAULT_SORT } from "../../_libs/sort-order"
import { elementRoot } from "@/lib/page-tree"

// THE TREE'S ONE DOOR (node step 912-2; Roma, Telegram 3614: «Все позиции динамические будут требовать обращения к инструментам которые
// будут их подгружать … вместо цифр вращаются индикаторы загрузки до сих пор данные не будут получены»). Every screen of Projects draws
// its shell at once and its island asks here:
//   GET ?at=<section or group>                  → { numbers, stats }           the three numbers over everything below; 916/917: what
//                                                lies below each of its rows (a section — each group, a group — each item, by its
//                                                slug): the status marks, how many, the newest event, the nearest contact
//   GET ?at=projects                            → { numbers, stats }           917: the home screen — over every group
//   GET ?at=<group>/<item>[/<folder id>]&sort=actual|last|popular|near&offset=N → { numbers (the first page), rows, total, next } — ten rows
//                                                a page, sorted here (Roma 3635: «ленивая загрузка например по 10 записей»)
//   GET ?at=<group>/<item>/<file id>            → { numbers, file, artifacts, steps }  a file, its artifacts (912-7), its steps
//   GET ?at=<group>/<item>/<file id>/<artifact> → { artifact, search }         912-7: an artifact with its body, for its screen
//   POST { at: "<group>/<item>[/<folder id>]", kind: "folder" | "file", title } → { ok, id, href } — «＋ Добавить» on any level
// 917: `&near=<lat>,<lon>&from=first|last` — the person's point at the press of «Рядом»: every row gets its distance from the place of its
// matters' first or last event (Roma, Telegram 4034); the point is used for this answer only and not kept here (the place door keeps it).
// Locked like every door of the Mini App (the admin role and the architect); never cached — the person's own work.
export const dynamic = "force-dynamic"

const NO_STORE = { "Cache-Control": "no-store" }
const LANG = /^[a-z]{2}$/
const SLUG = /^[a-z0-9][a-z0-9-]{0,60}$/
const SECTIONS = (raw as unknown as { sections: { slug: string; groups: { slug: string }[] }[] }).sections
const answer = (body: object, status = 200) => NextResponse.json(body, { status, headers: NO_STORE })

export async function GET(req: NextRequest, { params }: { params: Promise<{ lang: string }> }) {
  const who = await adminOfMiniApp(req)
  if (who !== 200) return answer({ ok: false }, who)
  const parts = String(req.nextUrl.searchParams.get("at") ?? "").split("/")
  const asked = req.nextUrl.searchParams.get("sort") as Sort | null
  const [nlat, nlon] = String(req.nextUrl.searchParams.get("near") ?? "").split(",")
  const pt = pointOf(nlat, nlon)
  const near: Near | null = pt ? { ...pt, from: req.nextUrl.searchParams.get("from") === "first" ? "first" : "last" } : null
  const page = { sort: asked && SORTS.includes(asked) ? asked : DEFAULT_SORT, offset: Math.max(0, Math.min(100_000, Number(req.nextUrl.searchParams.get("offset")) || 0)), near }
  try {
    if (parts.length === 1 && parts[0] === "projects") {
      const all = SECTIONS.flatMap((s) => s.groups.map((g) => g.slug))
      return answer({ ok: true, numbers: await groupsNumbers(all), stats: await placesStats(all, near) })
    }
    if (parts.length === 1 && SLUG.test(parts[0])) {
      const section = SECTIONS.find((s) => s.slug === parts[0])
      const holder = section ? null : SECTIONS.find((s) => s.groups.some((g) => g.slug === parts[0]))
      const groups = section ? section.groups.map((g) => g.slug) : holder ? [parts[0]] : null
      if (!groups) return answer({ ok: false, error: "no-place" }, 404)
      // a section's rows are its groups; a group's rows are its items, keyed by the item's own slug
      const rows = section ? groups : (readItems(treeDir(elementRoot()), holder!.slug, parts[0]) as { slug: string }[]).map((it) => `${parts[0]}/${it.slug}`)
      const stats = Object.fromEntries(Object.entries(await placesStats(rows, near)).map(([k, v]) => [k.split("/").pop() as string, v]))
      return answer({ ok: true, numbers: await groupsNumbers(groups), stats })
    }
    const project = projectOf(parts.slice(0, 2).join("/"))
    if (!project || parts.length > 4) return answer({ ok: false, error: "bad-at" }, 400)
    if (parts.length === 2) return answer({ ok: true, ...(await levelOf(project, null, page)) })
    if (!isId(parts[2])) return answer({ ok: false, error: "bad-at" }, 400)
    if (parts.length === 4) {
      const artifact = isId(parts[3]) ? await artifactFor(project, parts[2], parts[3]) : null
      // 968-G1a-1: whether search engines would find it once public — the window of the press tells the person so
      return artifact ? answer({ ok: true, artifact, search: openToSearch(artifact.lang, (await params).lang) }) : answer({ ok: false, error: "no-artifact" }, 404)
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
