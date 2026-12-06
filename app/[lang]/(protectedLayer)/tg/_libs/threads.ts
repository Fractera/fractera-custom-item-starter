import "server-only"
import type { TimelineStep } from "@/_tools/thread-timeline/types/thread-timeline"
import { readPlan } from "@/lib/cron/due"
import { entryChecks, hm, occursOn } from "@/lib/cron/occurs.mjs"
import { db } from "@/lib/db"
import { dataServiceReady } from "@/lib/fractera/data-service"
import { learn } from "@/lib/fractera/knowledge"
import { forget, remember } from "@/lib/fractera/vectors"
import { elementRoot } from "@/lib/page-tree"
import { flush, skeletonGraph } from "@/lib/projects/mirror.mjs"
import { addFolder, addThread, briefOf, children, eventMediaType, fileNumbers, filesUnder, getNode, isId, listEvents, mediaOfEvents, numbersOf, pathOf } from "@/lib/projects/threads.mjs"
import { artifactOfMedia, getArtifact, listArtifacts } from "@/lib/projects/artifacts.mjs"
import { fileMarks, sumMarks } from "@/lib/projects/marks.mjs"
import type { ArtifactView } from "@/lib/artifacts/types"
import raw from "../_data/projects.json"
import { readItems, treeDir } from "./projects-catalog.mjs"

// The tree of the Mini App's Projects below an item, for the screens (node step 912-2; Roma, Telegram 3614: «на любой вкладке могла
// быть разные глубина … верхняя вкладка которая показывает три цифры … вместо цифр вращаются индикаторы загрузки»). Read through the
// server's own executor (`lib/db`) by the functions of `lib/projects/threads.mjs` — the tables' only writer; the door `tg/api/level`
// serves it to the screens' islands. The three numbers count by the calendar's own rule (`lib/cron/occurs.mjs`) over data/cron.json:
// time's one truth (Roma 3602). A write from the Mini App is mirrored into the graph after the answer (`mirrorNow`).

export type Numbers = { records: number; withTasks: number; today: number }
/** 916 (Roma, Telegram 3997, 4007): the status marks of a row — every file below it, overdue · active · done. */
export type Marks = { overdue: number; active: number; done: number }
export type TreeRow = { id: string; kind: "folder" | "file"; title: string; when: number; state: string; line: string | null; soon: number | null; marks?: Marks }
/** A step of a file — the shape the timeline tool draws (912-3). */
export type TreeStep = TimelineStep
/** 916: `late` — the minute of its next step when that minute passed undone (the file is overdue); `soon` — the next minute ahead. */
export type TreeFile = { id: string; title: string; state: string; summary: string; nextStep: string | null; soon: number | null; late: number | null }
export type NodeHead = { id: string; kind: "folder" | "file"; title: string; state: string; path: { id: string; title: string }[] }
/** 912-7: an artifact of a file as «Артефакты» lists it — without its body. */
export type TreeArtifact = { id: string; tool: string; title: string; updatedAt: number }

type Row = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any
type Words = Record<string, string | undefined>
type RawItem = { slug: string; title: Words }
const SECTIONS = (raw as unknown as { sections: { slug: string; title: Words; groups: { slug: string; title: Words; line?: Words }[] }[] }).sections

/** The server's executor for the tree's functions: a reading statement returns its rows, a writing one runs. */
const sql = async (text: string, params: unknown[] = []): Promise<Row[]> =>
  /^\s*(select|with|pragma)\b/i.test(text) ? ((await db.prepare(text).all(...params)) as Row[]) : (await db.prepare(text).run(...params), [])

/** When the soonest of these calendar entries fires next (unix seconds), or null — none of them is on or ahead. */
function soonest(ids: (string | null)[], now = new Date()): number | null {
  const plan = readPlan()
  if (!plan) return null
  const on = entryChecks(plan, now)
  let best: number | null = null
  for (const id of ids) {
    const s = id && on.active(id) ? plan.schedules.find((x) => x.id === id) : null
    if (!s) continue
    const [h, m] = s.time.split(":").map(Number)
    for (let i = 0; i < 400; i++) {
      const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i)
      if (!occursOn(s, day) || (i === 0 && s.time <= hm(now))) continue
      const at = Math.floor(new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m).getTime() / 1000)
      if (best === null || at < best) best = at
      break
    }
  }
  return best
}

const checks = () => entryChecks(readPlan())

/** 916: each file's newest event kind — a `reminder` with nothing after it is a question the person has not answered. */
async function lastKinds(ids: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>()
  if (!ids.length) return out
  for (const e of await sql(`SELECT thread, kind FROM tg_thread_events WHERE thread IN (${ids.map(() => "?").join(", ")}) ORDER BY at DESC, rowid DESC`, ids)) {
    if (!out.has(e.thread)) out.set(e.thread, e.kind)
  }
  return out
}

/** 916: when a file that is not closed became overdue, or null: the clock's reminder with nothing after it (its minute), else the minute
 *  of its one-time next step when it passed. */
function lateOf(node: Row, events: Row[], now = new Date()): number | null {
  if (node.state === "done" || node.state === "cancelled") return null
  const newest = [...events].sort((a, b) => b.at - a.at)[0]
  if (newest?.kind === "reminder") return newest.happened_at ?? newest.at
  if (!node.next_entry) return null
  const s = readPlan()?.schedules.find((x) => x.id === node.next_entry)
  if (!s || s.repeat !== "once" || !s.enabled) return null
  const [y, mo, d] = s.start.split("-").map(Number)
  const [h, mi] = s.time.split(":").map(Number)
  const at = new Date(y, mo - 1, d, h, mi)
  return at <= now ? Math.floor(at.getTime() / 1000) : null
}
const clip = (s: unknown, n: number) => { const t = String(s ?? "").replace(/\s+/g, " ").trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t }

/** 916: each file's own mark by the calendar (lib/projects/marks.mjs — overdue · active · done; a cancelled one none). */
async function marksOfFiles(files: Row[]): Promise<Map<string, "overdue" | "active" | "done" | null>> {
  if (!files.length) return new Map()
  const ids = files.map((f) => f.id as string)
  const marks = ids.map(() => "?").join(", ")
  const planned = await sql(`SELECT thread, id, entry, status FROM tg_thread_events WHERE status = 'planned' AND entry IS NOT NULL AND thread IN (${marks})`, ids)
  const kinds = await lastKinds(ids)
  return fileMarks(files as { id: string; state: string; next_entry?: string | null }[], planned as { thread: string; id: string; entry: string | null; status: string }[], readPlan(), new Date(), kinds) as Map<string, "overdue" | "active" | "done" | null>
}

/** 916: the marks of the rows of a section's, a group's or the home screen — each key a group (`<group>`, every item of it) or an item
 *  (`<group>/<item>`), summed over every file below it. */
export async function placesMarks(keys: string[]): Promise<Record<string, Marks>> {
  const tree = treeDir(elementRoot())
  const projectsOf = (key: string): string[] => {
    if (key.includes("/")) return [key]
    const section = SECTIONS.find((s) => s.groups.some((x) => x.slug === key))?.slug
    return section ? (readItems(tree, section, key) as RawItem[]).map((it) => `${key}/${it.slug}`) : []
  }
  const wanted = new Map(keys.map((k) => [k, projectsOf(k)]))
  const files = await filesUnder(sql, { projects: [...new Set([...wanted.values()].flat())] })
  const marks = await marksOfFiles(files)
  const out: Record<string, Marks> = {}
  for (const [key, list] of wanted) out[key] = sumMarks(marks, files.filter((f: Row) => list.includes(f.project)).map((f: Row) => f.id)) as Marks
  return out
}

/** A node's title, kind, state and the folders above it — the head a screen draws; null — no such node under that item. */
export async function nodeHead(project: string, id: string): Promise<NodeHead | null> {
  const node = await getNode(sql, id)
  if (!node || node.project !== project) return null
  const path = (await pathOf(sql, id)).map((p: { id: string; title: string }) => ({ id: p.id, title: p.title }))
  return { id: node.id, kind: node.kind, title: node.title, state: node.state, path }
}

export type Sort = "fresh" | "active" | "urgent"
export const SORTS: Sort[] = ["fresh", "active", "urgent"]
/** A page of a level (Roma 3635: «ленивая загрузка например по 10 записей»). */
export const PAGE = 10
const RANK: Record<string, number> = { open: 0, waiting: 0, done: 2, cancelled: 2 }
const rank = (r: TreeRow) => (r.kind === "folder" ? 1 : RANK[r.state] ?? 0)

/** The provisional rules (Roma 3614: «Принцип сортировки обсудим позже»): newest by the last event; active — chats in work first, then
 *  folders, the finished last; urgent — the nearest Cron task first. Sorted here, on the server, so every page continues the same order. */
export function sortRows(rows: TreeRow[], sort: Sort): TreeRow[] {
  // an id starts with its birth time in base 36: at the same second the larger id is the newer one
  const fresh = (a: TreeRow, b: TreeRow) => b.when - a.when || (a.id < b.id ? 1 : -1)
  if (sort === "active") return [...rows].sort((a, b) => rank(a) - rank(b) || fresh(a, b))
  if (sort === "urgent") return [...rows].sort((a, b) => (a.soon ?? Infinity) - (b.soon ?? Infinity) || fresh(a, b))
  return [...rows].sort(fresh)
}

/** One level — the item itself (`folder` none) or a folder: a page of its rows in the chosen order (each file with its newest words),
 *  the offset of the next page, and — with the first page — its three numbers over everything below. */
export async function levelOf(project: string, folder: string | null, { sort = "fresh", offset = 0 }: { sort?: Sort; offset?: number } = {}):
  Promise<{ numbers?: Numbers; rows: TreeRow[]; total: number; next: number | null }> {
  const nodes = await children(sql, { project, parent: folder })
  const files = nodes.filter((n: Row) => n.kind === "file").map((n: Row) => n.id as string)
  const entries = new Map<string, (string | null)[]>(nodes.map((n: Row) => [n.id as string, [n.next_entry ?? null]]))
  if (files.length) {
    const marks = files.map(() => "?").join(", ")
    for (const e of await sql(`SELECT thread, entry FROM tg_thread_events WHERE status = 'planned' AND entry IS NOT NULL AND thread IN (${marks})`, files)) entries.get(e.thread)?.push(e.entry)
  }
  const all = sortRows(nodes.map((n: Row) => ({
    id: n.id, kind: n.kind, title: n.title, when: n.last_event, state: n.state, line: null,
    soon: n.kind === "file" ? soonest(entries.get(n.id) ?? []) : null,
  })) as TreeRow[], sort)
  const page = all.slice(offset, offset + PAGE)
  const ids = page.filter((r) => r.kind === "file").map((r) => r.id)
  if (ids.length) {
    const lines = new Map<string, string>()
    for (const e of await sql(`SELECT thread, text FROM tg_thread_events WHERE thread IN (${ids.map(() => "?").join(", ")}) ORDER BY at DESC, rowid DESC`, ids)) {
      if (!lines.has(e.thread)) lines.set(e.thread, clip(e.text, 140))
    }
    for (const r of page) r.line = lines.get(r.id) ?? null
  }
  // 916: a folder carries the marks of every file below it, a file its own
  for (const r of page) {
    const below = r.kind === "folder" ? await filesUnder(sql, { folder: r.id }) : nodes.filter((n: Row) => n.id === r.id)
    r.marks = sumMarks(await marksOfFiles(below), below.map((f: Row) => f.id)) as Marks
  }
  const numbers = offset === 0 ? ((await numbersOf(sql, await filesUnder(sql, folder ? { folder } : { project }), checks())) as Numbers) : undefined
  return { ...(numbers ? { numbers } : {}), rows: page, total: all.length, next: offset + PAGE < all.length ? offset + PAGE : null }
}

/** A file with its numbers (its records, steps with a task on, today's), its artifacts (912-7) and its steps, the newest first. */
export async function fileOf(project: string, id: string): Promise<{ numbers: Numbers; file: TreeFile; artifacts: TreeArtifact[]; steps: TreeStep[] } | null> {
  const node = await getNode(sql, id)
  if (!node || node.project !== project || node.kind !== "file") return null
  const events = await listEvents(sql, id)
  const media = (await mediaOfEvents(sql, events.map((e: Row) => e.id))) as Map<string, { id: string; type: string }[]>
  return {
    numbers: fileNumbers(node, events, checks()) as Numbers,
    artifacts: (await listArtifacts(sql, id)).map((a: Row) => ({ id: a.id, tool: a.tool, title: a.title, updatedAt: a.updated_at })),
    file: { id: node.id, title: node.title, state: node.state, summary: node.summary, nextStep: node.next_step, soon: soonest([node.next_entry]), late: lateOf(node, events) },
    steps: events.map((e: Row) => ({
      id: e.id, kind: e.kind, status: e.status, at: e.at, happened: e.happened_at ?? null, text: e.text, task: e.task, got: e.got, result: e.result, parent: e.parent,
      soon: e.status === "planned" ? soonest([e.entry]) : null,
      media: media.get(e.id) ?? [],
    })),
  }
}

/** 912-7: an artifact of a file under this item, with its body — what its page draws; null — no such artifact of that file. */
export async function artifactFor(project: string, file: string, id: string): Promise<ArtifactView | null> {
  const node = await getNode(sql, file)
  const art = node && node.project === project && node.kind === "file" ? await getArtifact(sql, id) : null
  if (!art || art.thread !== node.id) return null
  return { id: art.id, tool: art.tool, version: art.version, title: art.title, body: art.body, updatedAt: art.updated_at }
}

/** 912-7: the artifact a picture of the storage belongs to — only such a picture is shown by the Mini App's door (and refused by the
 *  element's open media route). */
export const artifactMedia = (media: string): Promise<string | null> => artifactOfMedia(sql, media)

/** 916: the type of a step's photo or video, or null — not a step's media. */
export const stepMedia = (media: string): Promise<string | null> => eventMediaType(sql, media)

/** The three numbers over every file of these groups — a section's or a group's screen. */
export async function groupsNumbers(groups: string[]): Promise<Numbers> {
  const projects = groups.flatMap((g) => {
    const section = SECTIONS.find((s) => s.groups.some((x) => x.slug === g))?.slug
    return section ? (readItems(treeDir(elementRoot()), section, g) as RawItem[]).map((it) => `${g}/${it.slug}`) : []
  })
  return (await numbersOf(sql, await filesUnder(sql, { projects }), checks())) as Numbers
}

/** A folder or a chat the person adds from the Mini App («＋ Добавить» on any level, my decision said in Telegram 3631). */
export async function addNode(input: { project: string; parent: string | null; kind: "folder" | "file"; title: string }): Promise<{ id: string }> {
  const base = { project: input.project, parent: input.parent, title: input.title }
  return input.kind === "folder" ? addFolder(sql, base) : addThread(sql, { ...base, text: input.title, source: { channel: "mini-app" } })
}

const all = (w: Words | undefined) => [...new Set(Object.values(w ?? {}).filter(Boolean))].join(" / ")
function placeOf(project: string): string {
  const [g, i] = project.split("/")
  for (const s of SECTIONS) {
    const group = s.groups.find((x) => x.slug === g)
    if (!group) continue
    const item = (readItems(treeDir(elementRoot()), s.slug, g) as RawItem[]).find((x) => x.slug === i)
    return `${all(group.title)} › ${item ? all(item.title) : i}`
  }
  return project.replace("/", " › ")
}

/** 912-3: a chat's brief for its agent at the press of «Перейти в чат» (the chat, or one of its steps) — with the chat's title and the
 *  step's words for the bot's line; null — no such chat (the press still goes to the chat, with the section alone). */
export async function briefFor(thread: unknown, event: unknown): Promise<{ title: string; place: string; step: string | null; brief: string } | null> {
  if (!isId(thread)) return null
  const node = await getNode(sql, thread as string)
  if (!node || node.kind !== "file") return null
  const events = await listEvents(sql, node.id)
  const focus = isId(event) && events.some((e: Row) => e.id === event) ? (event as string) : null
  const above = (await pathOf(sql, node.id)).slice(0, -1).map((p: { title: string }) => p.title)
  const place = [placeOf(node.project), ...above].join(" › ")
  return { title: node.title, place, step: focus ? events.find((e: Row) => e.id === focus)?.text ?? null : null, brief: briefOf({ node, events, place, focus }) }
}

/** What the graph and the cards' vectors owe, written now — after a write of the Mini App's door (the agent's command flushes its own
 *  writes). 912-4: the cards' vectors — what the core's per-message hook searches — through this element's own vector client. */
export async function mirrorNow(): Promise<void> {
  const tree = treeDir(elementRoot())
  const vectors = dataServiceReady() ? { put: remember, drop: forget } : null
  await flush({ sql, learn, vectors, placeOf, skeleton: skeletonGraph(SECTIONS, (s: string, g: string) => readItems(tree, s, g)) })
}
