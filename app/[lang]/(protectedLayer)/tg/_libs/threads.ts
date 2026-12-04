import "server-only"
import { readPlan } from "@/lib/cron/due"
import { entryChecks, hm, occursOn } from "@/lib/cron/occurs.mjs"
import { db } from "@/lib/db"
import { learn } from "@/lib/fractera/knowledge"
import { elementRoot } from "@/lib/page-tree"
import { flush, skeletonGraph } from "@/lib/projects/mirror.mjs"
import { addFolder, addThread, children, fileNumbers, filesUnder, getNode, listEvents, numbersOf, pathOf } from "@/lib/projects/threads.mjs"
import raw from "../_data/projects.json"
import { readItems, treeDir } from "./projects-catalog.mjs"

// The tree of the Mini App's Projects below an item, for the screens (node step 912-2; Roma, Telegram 3614: «на любой вкладке могла
// быть разные глубина … верхняя вкладка которая показывает три цифры … вместо цифр вращаются индикаторы загрузки»). Read through the
// server's own executor (`lib/db`) by the functions of `lib/projects/threads.mjs` — the tables' only writer; the door `tg/api/level`
// serves it to the screens' islands. The three numbers count by the calendar's own rule (`lib/cron/occurs.mjs`) over data/cron.json:
// time's one truth (Roma 3602). A write from the Mini App is mirrored into the graph after the answer (`mirrorNow`).

export type Numbers = { records: number; withTasks: number; today: number }
export type TreeRow = { id: string; kind: "folder" | "file"; title: string; when: number; state: string; line: string | null; soon: number | null }
export type TreeStep = {
  id: string; kind: string; status: "planned" | "active" | "done"; at: number; text: string
  task: string | null; got: string | null; result: string | null; parent: string | null; soon: number | null
}
export type TreeFile = { id: string; title: string; state: string; summary: string; nextStep: string | null; soon: number | null }
export type NodeHead = { id: string; kind: "folder" | "file"; title: string; state: string; path: { id: string; title: string }[] }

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
const clip = (s: unknown, n: number) => { const t = String(s ?? "").replace(/\s+/g, " ").trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t }

/** A node's title, kind, state and the folders above it — the head a screen draws; null — no such node under that item. */
export async function nodeHead(project: string, id: string): Promise<NodeHead | null> {
  const node = await getNode(sql, id)
  if (!node || node.project !== project) return null
  const path = (await pathOf(sql, id)).map((p: { id: string; title: string }) => ({ id: p.id, title: p.title }))
  return { id: node.id, kind: node.kind, title: node.title, state: node.state, path }
}

/** One level — the item itself (`folder` none) or a folder: its three numbers and its rows, every file with its newest words. */
export async function levelOf(project: string, folder: string | null): Promise<{ numbers: Numbers; rows: TreeRow[] }> {
  const nodes = await children(sql, { project, parent: folder })
  const numbers = (await numbersOf(sql, await filesUnder(sql, folder ? { folder } : { project }), checks())) as Numbers
  const files = nodes.filter((n: Row) => n.kind === "file").map((n: Row) => n.id as string)
  const marks = files.map(() => "?").join(", ")
  const lines = new Map<string, string>()
  const entries = new Map<string, (string | null)[]>(nodes.map((n: Row) => [n.id as string, [n.next_entry ?? null]]))
  if (files.length) {
    for (const e of await sql(`SELECT thread, text FROM tg_thread_events WHERE thread IN (${marks}) ORDER BY at DESC, rowid DESC`, files)) {
      if (!lines.has(e.thread)) lines.set(e.thread, clip(e.text, 140))
    }
    for (const e of await sql(`SELECT thread, entry FROM tg_thread_events WHERE status = 'planned' AND entry IS NOT NULL AND thread IN (${marks})`, files)) entries.get(e.thread)?.push(e.entry)
  }
  const rows = nodes.map((n: Row) => ({
    id: n.id, kind: n.kind, title: n.title, when: n.last_event, state: n.state,
    line: lines.get(n.id) ?? null, soon: n.kind === "file" ? soonest(entries.get(n.id) ?? []) : null,
  })) as TreeRow[]
  return { numbers, rows }
}

/** A file with its numbers (its records, steps with a task on, today's) and its steps, the newest first. */
export async function fileOf(project: string, id: string): Promise<{ numbers: Numbers; file: TreeFile; steps: TreeStep[] } | null> {
  const node = await getNode(sql, id)
  if (!node || node.project !== project || node.kind !== "file") return null
  const events = await listEvents(sql, id)
  return {
    numbers: fileNumbers(node, events, checks()) as Numbers,
    file: { id: node.id, title: node.title, state: node.state, summary: node.summary, nextStep: node.next_step, soon: soonest([node.next_entry]) },
    steps: events.map((e: Row) => ({
      id: e.id, kind: e.kind, status: e.status, at: e.at, text: e.text, task: e.task, got: e.got, result: e.result, parent: e.parent,
      soon: e.status === "planned" ? soonest([e.entry]) : null,
    })),
  }
}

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

/** What the graph owes, written now — after a write of the Mini App's door (the agent's command flushes its own writes). */
export async function mirrorNow(): Promise<void> {
  const tree = treeDir(elementRoot())
  await flush({ sql, learn, placeOf, skeleton: skeletonGraph(SECTIONS, (s: string, g: string) => readItems(tree, s, g)) })
}
