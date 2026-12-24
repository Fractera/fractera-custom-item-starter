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
import { SUPPORTED_LANGUAGES } from "@/config/translations/translations.config"
import { artifactOfMedia, getArtifact, listArtifacts, setPublic } from "@/lib/projects/artifacts.mjs"
import { coverStep } from "@/lib/covers/step.mjs"
import { isCoverMedia, matterCover } from "@/lib/projects/covers.mjs"
import { matterPhoto } from "@/lib/projects/matter-card.mjs"
import { choiceOf, openDrafts } from "@/lib/projects/choices.mjs"
import { fileMarks, sumMarks } from "@/lib/projects/marks.mjs"
import { distanceM, placeOfMatter, placesOfEvents } from "@/lib/projects/places.mjs"
import { placeNextOf } from "@/lib/projects/near.mjs"
import { shownBody } from "@/lib/artifacts/text.mjs"
import type { ArtifactArticleView } from "@/lib/artifacts/types"
import raw from "../_data/projects.json"
import { DEFAULT_SORT, orderKeys, type RowStats, SORT_KEYS, type SortKey } from "./sort-order"
import { readItems, treeDir } from "./projects-catalog.mjs"

// The tree of the Mini App's Projects below an item, for the screens (node step 912-2; Roma, Telegram 3614: «на любой вкладке могла
// быть разные глубина … верхняя вкладка которая показывает три цифры … вместо цифр вращаются индикаторы загрузки»). Read through the
// server's own executor (`lib/db`) by the functions of `lib/projects/threads.mjs` — the tables' only writer; the door `tg/api/level`
// serves it to the screens' islands. The three numbers count by the calendar's own rule (`lib/cron/occurs.mjs`) over data/cron.json:
// time's one truth (Roma 3602). A write from the Mini App is mirrored into the graph after the answer (`mirrorNow`).

export type Numbers = { records: number; withTasks: number; today: number }
/** 916 (Roma, Telegram 3997, 4007): the status marks of a row — every file below it, overdue · active · done. */
export type Marks = { overdue: number; active: number; done: number }
export type TreeRow = { id: string; kind: "folder" | "file"; title: string; when: number; state: string; line: string | null; soon: number | null; marks?: Marks; records?: number; distance?: number | null; cover?: string | null }
/** A step of a file — the shape the timeline tool draws (912-3). */
export type TreeStep = TimelineStep
/** 916: `late` — the minute of its next step when that minute passed undone (the file is overdue); `soon` — the next minute ahead. */
export type TreeFile = { id: string; title: string; state: string; summary: string; nextStep: string | null; soon: number | null; late: number | null
  /** 918: the next contact BY PLACE — the file's armed plan (`lib/projects/near.mjs`): its place's name and circle in metres */
  nextPlace?: { name: string; radius: number } | null }
/** 917: where an event happened — its own place (said or marked) or the track's point nearest in time. */
export type TreePlace = { name: string | null; lat: number | null; lon: number | null; source: string }
/** 917: «Рядом» — the person's point at the press and which event of a matter counts: its first or its last (Roma, Telegram 4034). */
export type Near = { lat: number; lon: number; from: "first" | "last" }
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

/** The calendar read once, for a list of matters: read again for every row, it was half the time of a level of 210 (23 Dec 2026). */
function calendarNow(now = new Date()) {
  const plan = readPlan()
  return plan ? { plan, now, on: entryChecks(plan, now) } : null
}

/** When the soonest of these calendar entries fires next (unix seconds), or null — none of them is on or ahead. */
function soonest(ids: (string | null)[], calendar = calendarNow()): number | null {
  if (!calendar) return null
  const { plan, now, on } = calendar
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

/** 917 (916's marks grown): what lies below each row of a section's, a group's or the home screen — each key a group (`<group>`, every
 *  item of it) or an item (`<group>/<item>`): the marks of its matters, how many, the newest event and the nearest next contact. */
export async function placesStats(keys: string[], near: Near | null = null): Promise<Record<string, RowStats>> {
  const tree = treeDir(elementRoot())
  const projectsOf = (key: string): string[] => {
    if (key.includes("/")) return [key]
    const section = SECTIONS.find((s) => s.groups.some((x) => x.slug === key))?.slug
    return section ? (readItems(tree, section, key) as RawItem[]).map((it) => `${key}/${it.slug}`) : []
  }
  const wanted = new Map(keys.map((k) => [k, projectsOf(k)]))
  const files = await filesUnder(sql, { projects: [...new Set([...wanted.values()].flat())] })
  const marks = await marksOfFiles(files)
  const dist = near ? await distancesOf(files, near) : null
  const out: Record<string, RowStats> = {}
  for (const [key, list] of wanted) {
    const mine = files.filter((f: Row) => list.includes(f.project))
    out[key] = { ...statsOf(mine, marks), ...(dist ? { distance: nearestOf(mine.map((f: Row) => f.id), dist) } : {}) }
  }
  return out
}

/** 917: the stats of some files — their marks, count, newest event and nearest next contact (open ones only). */
function statsOf(files: Row[], marks: Map<string, "overdue" | "active" | "done" | null>): RowStats {
  const m = sumMarks(marks, files.map((f) => f.id)) as Marks
  const open = files.filter((f) => f.state !== "done" && f.state !== "cancelled")
  return {
    ...m,
    records: files.length,
    last: files.length ? Math.max(...files.map((f) => Number(f.last_event) || 0)) : null,
    soon: soonest(open.map((f) => f.next_entry ?? null)),
  }
}

/** 917: each file's distance in metres from the person's point — from the place of its first or last event; none — no entry. */
async function distancesOf(files: Row[], near: Near): Promise<Map<string, number>> {
  const out = new Map<string, number>()
  if (!files.length) return out
  const ids = files.map((f) => f.id as string)
  const events = await sql(`SELECT id, thread, at, happened_at FROM tg_thread_events WHERE thread IN (${ids.map(() => "?").join(", ")})`, ids)
  const places = (await placesOfEvents(sql, events as { id: string; at: number; happened_at?: number | null }[])) as Map<string, TreePlace>
  for (const id of ids) {
    const p = placeOfMatter(events.filter((e: Row) => e.thread === id), places, near.from) as TreePlace | null
    if (p && p.lat !== null && p.lon !== null) out.set(id, distanceM({ lat: near.lat, lon: near.lon }, { lat: p.lat, lon: p.lon }))
  }
  return out
}
const nearestOf = (ids: string[], d: Map<string, number>) => { const xs = ids.map((i) => d.get(i)).filter((x): x is number => x !== undefined); return xs.length ? Math.min(...xs) : null }

/** A node's title, kind, state and the folders above it — the head a screen draws; null — no such node under that item. */
/** 972: a proposed matter for its start window — the place, the title, the agent's retelling and recommendation, the person's press
 *  and the file it bore. null — no such proposal. */
export type ChoiceView = { id: string; project: string; title: string; retold: string; recommend: "work" | "later" | "talk"; chosen: "work" | "later" | "talk" | "drop" | null; file: string | null }
export async function choiceFor(id: string): Promise<ChoiceView | null> {
  return (await choiceOf(sql, id)) as ChoiceView | null
}

/** 993-11-4: the proposals that still wait for the person's press — at most four, the newest first; `all` — how many wait. */
export async function openChoices(): Promise<{ rows: { id: string; project: string; title: string; at: number }[]; all: number }> {
  return (await openDrafts(sql)) as { rows: { id: string; project: string; title: string; at: number }[]; all: number }
}

export async function nodeHead(project: string, id: string): Promise<NodeHead | null> {
  const node = await getNode(sql, id)
  if (!node || node.project !== project) return null
  const path = (await pathOf(sql, id)).map((p: { id: string; title: string }) => ({ id: p.id, title: p.title }))
  return { id: node.id, kind: node.kind, title: node.title, state: node.state, path }
}

export type Sort = SortKey
export const SORTS: Sort[] = SORT_KEYS
/** A page of a level (Roma 3635: «ленивая загрузка например по 10 записей»). */
export const PAGE = 10

/** 917 (Roma, Telegram 4032): a level's rows in one of the four orders of Projects — the rule `_libs/sort-order.ts`, the same as the
 *  screens' islands use; sorted here, on the server, so every page continues the same order. The newest first breaks every tie (an id
 *  starts with its birth time in base 36: at the same second the larger id is the newer one). */
export function sortRows(rows: TreeRow[], sort: Sort, stats: Record<string, RowStats>): TreeRow[] {
  const fresh = [...rows].sort((a, b) => b.when - a.when || (a.id < b.id ? 1 : -1))
  const byId = new Map(fresh.map((r) => [r.id, r]))
  return orderKeys(fresh.map((r) => r.id), stats, sort).map((id) => byId.get(id)!)
}

/** One level — the item itself (`folder` none) or a folder: a page of its rows in the chosen order (each file with its newest words),
 *  the offset of the next page, and — with the first page — its three numbers over everything below. */
export async function levelOf(project: string, folder: string | null, { sort = DEFAULT_SORT, offset = 0, near = null }: { sort?: Sort; offset?: number; near?: Near | null } = {}):
  Promise<{ numbers?: Numbers; rows: TreeRow[]; total: number; next: number | null }> {
  const nodes = await children(sql, { project, parent: folder })
  const files = nodes.filter((n: Row) => n.kind === "file").map((n: Row) => n.id as string)
  const entries = new Map<string, (string | null)[]>(nodes.map((n: Row) => [n.id as string, [n.next_entry ?? null]]))
  if (files.length) {
    const marks = files.map(() => "?").join(", ")
    for (const e of await sql(`SELECT thread, entry FROM tg_thread_events WHERE status = 'planned' AND entry IS NOT NULL AND thread IN (${marks})`, files)) entries.get(e.thread)?.push(e.entry)
  }
  const calendar = calendarNow()
  const rows = nodes.map((n: Row) => ({
    id: n.id, kind: n.kind, title: n.title, when: n.last_event, state: n.state, line: null,
    soon: n.kind === "file" ? soonest(entries.get(n.id) ?? [], calendar) : null,
  })) as TreeRow[]
  // 916/917: a folder carries the stats of every file below it, a file its own — every row, so the order sees them all
  // 1006: the level's own files are read in one go — asked row by row, a level of 210 matters took 0.75 s for every page of ten (23 Dec 2026)
  const stats: Record<string, RowStats> = {}
  const own = new Map(nodes.filter((n: Row) => n.kind === "file").map((n: Row) => [n.id as string, n]))
  const ownMarks = await marksOfFiles([...own.values()])
  const ownDist = near && sort === "near" ? await distancesOf([...own.values()], near) : null
  for (const r of rows) {
    const file = own.get(r.id)
    const below = file ? [file] : await filesUnder(sql, { folder: r.id })
    const dist = near && sort === "near" ? nearestOf(below.map((f: Row) => f.id), file && ownDist ? ownDist : await distancesOf(below, near)) : undefined
    stats[r.id] = { ...statsOf(below, file ? ownMarks : await marksOfFiles(below)), ...(r.kind === "file" ? { soon: r.soon } : {}), ...(dist !== undefined ? { distance: dist } : {}) }
    r.distance = dist ?? null
    r.marks = { overdue: stats[r.id].overdue, active: stats[r.id].active, done: stats[r.id].done }
    r.records = stats[r.id].records
  }
  // a file's popularity is how much was said in it — its events; a folder's, how many matters it holds
  if (files.length) {
    for (const c of await sql(`SELECT thread, COUNT(*) AS n FROM tg_thread_events WHERE thread IN (${files.map(() => "?").join(", ")}) GROUP BY thread`, files)) {
      if (stats[c.thread]) stats[c.thread].records = Number(c.n)
    }
  }
  const all = sortRows(rows, sort, stats)
  const page = all.slice(offset, offset + PAGE)
  const ids = page.filter((r) => r.kind === "file").map((r) => r.id)
  if (ids.length) {
    const lines = new Map<string, string>()
    for (const e of await sql(`SELECT thread, text FROM tg_thread_events WHERE thread IN (${ids.map(() => "?").join(", ")}) ORDER BY at DESC, rowid DESC`, ids)) {
      if (!lines.has(e.thread)) lines.set(e.thread, clip(e.text, 140))
    }
    for (const r of page) r.line = lines.get(r.id) ?? null
    // 971-6: a matter's drawn cover at its row's start — its storage id; the Mini App's locked picture door serves it
    const covers = new Map<string, string>()
    for (const c of await sql(`SELECT node, media FROM tg_node_covers WHERE media IS NOT NULL AND node IN (${ids.map(() => "?").join(", ")})`, ids)) covers.set(c.node, String(c.media))
    for (const r of page) if (covers.has(r.id)) r.cover = covers.get(r.id)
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
  const places = (await placesOfEvents(sql, events as { id: string; at: number; happened_at?: number | null }[])) as Map<string, TreePlace>
  return {
    numbers: fileNumbers(node, events, checks()) as Numbers,
    artifacts: (await listArtifacts(sql, id)).map((a: Row) => ({ id: a.id, tool: a.tool, title: a.title, updatedAt: a.updated_at })),
    file: { id: node.id, title: node.title, state: node.state, summary: node.summary, nextStep: node.next_step, soon: soonest([node.next_entry]), late: lateOf(node, events),
      nextPlace: await placeNextOf(sql, id).then((r: Row | null) => (r ? { name: r.name, radius: r.radius_m } : null)) },
    steps: events.map((e: Row) => ({
      id: e.id, kind: e.kind, status: e.status, at: e.at, happened: e.happened_at ?? null, text: e.text, task: e.task, got: e.got, result: e.result, parent: e.parent,
      soon: e.status === "planned" ? soonest([e.entry]) : null,
      media: media.get(e.id) ?? [],
      place: places.get(e.id) ?? null,
    })),
  }
}

/** 968-G1a-1: an artifact as its owner's screens draw it — with its page on the site: public or not, and the language of its words. 975:
 *  with its questions and its matter's drawn cover — the owner sees the whole article before opening it to everybody. */
export type OwnArtifact = ArtifactArticleView & { description: string; isPublic: boolean; lang: string | null }
const ownOf = async (a: Row): Promise<OwnArtifact> => ({ id: a.id, tool: a.tool, version: a.version, title: a.title, body: shownBody(a), updatedAt: a.updated_at, description: a.description, isPublic: Boolean(a.public_at),
  lang: (SUPPORTED_LANGUAGES as readonly string[]).includes(a.lang) ? a.lang : null, faq: a.faq ?? [], cover: ((await matterCover(sql, a.thread)) as Row | null)?.media ?? null })

/** 912-7: an artifact of a file under this item, with its body — what its screen draws; null — no such artifact of that file. */
export async function artifactFor(project: string, file: string, id: string): Promise<OwnArtifact | null> {
  const node = await getNode(sql, file)
  const art = node && node.project === project && node.kind === "file" ? await getArtifact(sql, id) : null
  return art && art.thread === file ? ownOf(art) : null
}

/** 968-G1a-1: an artifact by its id alone — its private page on the site asks for it so. */
export async function ownArtifact(id: string): Promise<OwnArtifact | null> {
  const art = await getArtifact(sql, id)
  return art ? ownOf(art) : null
}

/** 968-G1a-1: the person's press «Сделать публичным» / «Сделать приватным»; null — no such artifact. `lang` — the page they pressed on. */
export async function publishArtifact(id: string, on: boolean, lang: string): Promise<OwnArtifact | null> {
  if (!(await getArtifact(sql, id))) return null
  return ownOf((await setPublic(sql, id, { on, lang })) as Row)
}

/** 972-7 (Roma, Telegram 1512: «на любом следующем шаге проверить существуют или нет картинки а потом отрисовать»): an artifact opened to
 *  everybody shows its matter's picture under its link — no picture and no run at work → the matter's cover run starts now. */
export async function coverForArtifact(id: string): Promise<void> {
  const art = await getArtifact(sql, id)
  const matter = art ? await getNode(sql, art.thread) : null
  if (matter) await coverStep(sql, { id: matter.id, title: matter.title })
}

/** 912-7: the artifact a picture of the storage belongs to — only such a picture is shown by the Mini App's door (and refused by the
 *  element's open media route). */
export const artifactMedia = (media: string): Promise<string | null> => artifactOfMedia(sql, media)

/** 916: the type of a step's photo or video, or null — not a step's media. */
export const stepMedia = (media: string): Promise<string | null> => eventMediaType(sql, media)
/** 971-6: a matter's drawn cover — shown by the same locked door as an artifact's pictures. */
export const coverMedia = (media: string): Promise<boolean> => isCoverMedia(sql, media)
/** 1011-11: the photo of a matter's own card — the title and its drawn cover, by the function that draws it for the bot; null — no such matter. */
export async function cardPhoto(id: string, lang: string): Promise<Buffer | null> {
  const node = await getNode(sql, id)
  return node?.kind === "file" ? matterPhoto(sql, { env: process.env, root: elementRoot(), lang }, node) : null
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
