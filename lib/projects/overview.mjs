// THE PROJECTS IN ONE CALL (node step 993-13; the owner of the node, 2026-12-21, Telegram 3519: «метод который при минимально
// количестве действий возвращает тебя список существующих проектов, сколько там всего было дел, сколько из них совершены сколько в
// активной фазе … чтобы сузить поиск … вокруг актуальных задач»). Two queries over this element's own tables, no model: every item's
// matters counted by state, and the live ones (open, waiting) newest first with their ids. A reader only — `threads.mjs` stays the one
// writer. The agent's `npm run projects -- overview [--json]` prints it; the per-message search narrows itself by the states it reads.
import { STATES } from './threads.mjs'

/** A live matter is led on; a closed one (done, cancelled) gives way to the live ones in every search (993-13). */
export const LIVE_STATES = ['open', 'waiting']
export const CLOSED_STATES = ['done', 'cancelled']
export const isClosed = (state) => CLOSED_STATES.includes(state)

const zero = () => Object.fromEntries([['all', 0], ...STATES.map((s) => [s, 0])])

/**
 * The whole tree in one answer: { totals, items, empty, listed }. `items` — the catalog's items in its order, each
 * { project: '<group>/<item>', place: '<its words>' }; an item that holds matters comes back with its counts and its live matters
 * ({ id, title, state, next, last }, newest first), one the catalog no longer lists keeps its own line (its place is its project);
 * `empty` — the catalog's items that hold none. Folders are never counted: a matter is a file.
 * @param {(text: string, params?: unknown[]) => Promise<Record<string, any>[]>} sql
 * @param {{ project: string, place: string }[]} [items]
 */
export async function overviewOf(sql, items = []) {
  const counts = await sql("SELECT project, state, COUNT(*) AS n FROM tg_nodes WHERE kind = 'file' GROUP BY project, state", [])
  const live = await sql(`SELECT id, project, title, state, next_step, last_event FROM tg_nodes WHERE kind = 'file' AND state IN (${LIVE_STATES.map(() => '?').join(', ')}) ORDER BY last_event DESC, id DESC`, LIVE_STATES)
  const by = new Map()
  const totals = zero()
  const of = (project) => {
    if (!by.has(project)) by.set(project, { project, place: project, counts: zero(), live: [] })
    return by.get(project)
  }
  for (const row of counts) {
    const n = Number(row.n) || 0
    const it = of(String(row.project))
    it.counts.all += n
    totals.all += n
    if (row.state in it.counts) { it.counts[row.state] += n; totals[row.state] += n }
  }
  for (const row of live) of(String(row.project)).live.push({ id: row.id, title: row.title, state: row.state, next: row.next_step ?? null, last: row.last_event ?? null })
  const listed = new Set()
  const out = []
  for (const { project, place } of items) {
    if (listed.has(project)) continue
    listed.add(project)
    const it = by.get(project)
    if (it) out.push({ ...it, place })
  }
  const strays = [...by.values()].filter((it) => !listed.has(it.project)).sort((a, b) => a.project.localeCompare(b.project))
  return { totals, items: [...out, ...strays], empty: [...listed].filter((p) => !by.has(p)).length, listed: listed.size }
}
