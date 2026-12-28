// THE GRAPH MIRROR OF THE PROJECTS (node step 912-2; Roma, Telegram 3571: «хранение зеркало архитектуры проектов в граф … должны делать
// функции а не искусственный интеллект»; 3583: «лучше напрямую взаимодействовать с элементом граф»). Functions turn the Mini App's tree
// and its threads into a READY graph for the node's graph element — no model anywhere — in this element's own space `projects`
// (`el-<id>.projects`), and find a thread again by the meaning of the person's words. The database stays the truth: the graph gives
// ids, the cards are read from the tables.
// What 912-1 measured on this node's graph (LightRAG 1.5.7, MiniLM-L12) and how the form follows it:
// - a repeated insert REPLACES an entity's description and ADDS a chunk whose text differs → the thread's card is the Thread entity's
//   description, written again on every change; chunks carry what never changes — each event once; the anchor (the first event) rides
//   every insert of its thread with the same text, so the same chunk id and no growth;
// - a query takes ≈ 3.5 s (p50 3529 ms): the agent's `find` asks it, the per-message hook never does (912-4 compares vectors locally);
// - threshold 0.45: 11 of 12 paraphrases found their thread, 1 of 8 outside phrases leaked.
// 🔒 Marks carry `:` and never `/`: LightRAG keeps only what follows the last `/` of file_path (node step 595-1) — a slash would cut the
// mark to its id and the thread would lose its place. `markOf` refuses it.
import { dayOf } from '../clock.mjs'
import { createHash } from 'node:crypto'
import { markMirrored, mirrorState, nodesOf, owed, projectOf, searchTexts, setMirrorState } from './threads.mjs'
import { isClosed } from './overview.mjs'
import { byWords, wordsOf } from './words.mjs'

export const SPACE = 'projects'
export const THRESHOLD = 0.45
const PART = /^[a-z0-9][a-z0-9-]{0,60}$/

/** `tg:<part>:<part>…` — each part lower-case latin, digits and dashes; anything else (a `/` first of all) throws. */
export function markOf(...parts) {
  for (const p of parts) {
    if (typeof p !== 'string' || !PART.test(p)) throw new Error(`a graph mark part is lower-case latin, digits and dashes — «${p}» is not (a «/» cuts the mark: LightRAG keeps what follows the last «/»)`)
  }
  return `tg:${parts.join(':')}`
}

/** A thread's mark `tg:<group>:<item>:<id>`. */
export function threadMark(project, id) {
  const p = projectOf(project)
  if (!p) throw new Error(`the project «${project}» is not <group>/<item>`)
  return markOf(...p.split('/'), id)
}

/** A mark back to what it names: a node of the tree (a file or a folder), an item, or a place (a section or a group — they share the
 *  Mini App's addresses). */
export function parseMark(mark) {
  const m = String(mark ?? '')
  if (!m.startsWith('tg:')) return null
  const parts = m.slice(3).split(':')
  if (!parts.every((p) => PART.test(p))) return null
  if (parts.length === 3) return { kind: 'node', project: `${parts[0]}/${parts[1]}`, id: parts[2] }
  if (parts.length === 2) return { kind: 'item', project: `${parts[0]}/${parts[1]}` }
  if (parts.length === 1) return { kind: 'place', slug: parts[0] }
  return null
}

const clip = (s, n) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t }
const dateOf = (unix) => dayOf(new Date(unix * 1000))

/** The card, compressed by functions — the Thread entity's description: title · place · state · tags · last event · next · gist. */
export function cardOf(thread, { last, place }) {
  const bits = [thread.title, place, thread.state]
  if (last) bits.push(`last: ${last.kind} — ${clip(last.text, 220)} (${dateOf(last.at)})`)
  if (thread.next_step) bits.push(`next: ${thread.next_step}`)
  if (thread.summary) bits.push(`gist: ${thread.summary}`)
  return bits.join(' · ')
}

/** An event's chunk: written once; its text depends only on the event and the thread's title and place. */
export const eventText = (thread, event, place) =>
  `${thread.title} · ${place} — ${event.kind}: ${clip(event.text, 1500)}${event.parties?.length ? ` · with ${event.parties.join(', ')}` : ''}`

/** Where a node lives in words: the item's place and the folders above it (the node itself not included). */
export const placeWith = (place, path) => [place, ...path.slice(0, -1).map((p) => p.title)].join(' › ')
const holderOf = (node, path) => { const up = path.at(-2); return up ? `Folder ${up.id}` : `Item ${node.project.replace('/', ':')}` }

/** One node → { chunks, entities, relationships }. A file: the anchor and the fresh events as chunks, the card as its Thread entity, the
 *  folder or item holding it, the people, companies and things its fresh events name. A folder: its name in its place as the chunk, a
 *  Folder entity, the folder or item that contains it. */
export function threadGraph({ thread, path = [], anchor, last, fresh = [], place }) {
  const mark = threadMark(thread.project, thread.id)
  const where = placeWith(place, path.length ? path : [{ id: thread.id, title: thread.title }])
  const holder = holderOf(thread, path)
  if (thread.kind === 'folder') {
    const src = `${thread.id}-folder`
    const name = `Folder ${thread.id}`
    return {
      chunks: [{ content: `${thread.title} · ${where} — a folder`, source_id: src, file_path: mark }],
      entities: [{ entity_name: name, entity_type: 'folder', description: `${thread.title} — a folder in ${where}`, source_id: src, file_path: mark }],
      relationships: [{ src_id: holder, tgt_id: name, description: `${where} contains the folder «${thread.title}»`, keywords: 'contains, folder', source_id: src, file_path: mark }],
    }
  }
  const chunks = []
  const seen = new Set()
  const chunk = (id, content) => { if (!seen.has(id)) { seen.add(id); chunks.push({ content, source_id: id, file_path: mark }) } }
  if (anchor) chunk(anchor.id, eventText(thread, anchor, where))
  else chunk(`${thread.id}-card`, `${thread.title} · ${where}`)
  for (const e of fresh) chunk(e.id, eventText(thread, e, where))
  const src = chunks[0].source_id
  const name = `Thread ${thread.id}`
  const entities = [{ entity_name: name, entity_type: 'thread', description: cardOf(thread, { last, place: where }), source_id: src, file_path: mark }]
  const relationships = [{ src_id: holder, tgt_id: name, description: `${where} holds the matter «${thread.title}»`, keywords: 'holds, file, chat', source_id: src, file_path: mark }]
  for (const e of fresh) {
    for (const p of e.parties ?? []) {
      entities.push({ entity_name: `Party ${p}`, entity_type: 'party', description: `${p} — named in «${thread.title}» (${where})`, source_id: e.id, file_path: mark })
      relationships.push({ src_id: name, tgt_id: `Party ${p}`, description: `«${thread.title}» involves ${p}`, keywords: 'with, involves', source_id: e.id, file_path: mark })
    }
  }
  return { chunks, entities, relationships }
}

const words = (w) => Object.values(w ?? {}).filter(Boolean)
const both = (w) => [...new Set(words(w))].join(' / ')

/** The tree with the same structure (Roma 3569: «все дерево ТМА дублируй в граф знаний с аналогичной структурой»): a chunk per group —
 *  its titles, what lives there and its items — is the source of its section, the group and its items; links contain → contain. */
export function skeletonGraph(sections, itemsOf) {
  const chunks = []
  const entities = []
  const relationships = []
  const named = new Set()
  for (const s of sections) {
    for (const g of s.groups ?? []) {
      const items = itemsOf(s.slug, g.slug)
      const src = `place-${g.slug}`
      chunks.push({
        content: `${both(s.title)} › ${both(g.title)}: ${words(g.line).join(' ')}${items.length ? ` Items: ${items.map((i) => both(i.title)).join(', ')}.` : ''}`,
        source_id: src, file_path: markOf(g.slug),
      })
      if (!named.has(s.slug)) {
        named.add(s.slug)
        entities.push({ entity_name: `Place ${s.slug}`, entity_type: 'section', description: `The section ${both(s.title)} of the Mini App's Projects.`, source_id: src, file_path: markOf(s.slug) })
      }
      entities.push({ entity_name: `Place ${g.slug}`, entity_type: 'group', description: `${both(g.title)} — ${words(g.line).join(' ')}`, source_id: src, file_path: markOf(g.slug) })
      relationships.push({ src_id: `Place ${s.slug}`, tgt_id: `Place ${g.slug}`, description: `${both(s.title)} contains ${both(g.title)}`, keywords: 'contains, section, group', source_id: src, file_path: markOf(g.slug) })
      for (const i of items) {
        entities.push({ entity_name: `Item ${g.slug}:${i.slug}`, entity_type: 'item', description: `${both(i.title)} in ${both(g.title)}${i.line ? ` — ${words(i.line).join(' ')}` : ''}`, source_id: src, file_path: markOf(g.slug, i.slug) })
        relationships.push({ src_id: `Place ${g.slug}`, tgt_id: `Item ${g.slug}:${i.slug}`, description: `${both(g.title)} contains ${both(i.title)}`, keywords: 'contains, item', source_id: src, file_path: markOf(g.slug, i.slug) })
      }
    }
  }
  return { chunks, entities, relationships }
}

const merge = (into, g) => { into.chunks.push(...g.chunks); into.entities.push(...g.entities); into.relationships.push(...g.relationships) }

// ── 912-4: THE CARDS' VECTORS — how a vague phrase finds its file before the agent reads it ─────────────────────────────────────────
// Roma, Telegram 3577: «пользователь говорит привет хочу продолжить с тобой работать над токенизацией активов … Как ты определишь о чем
// он говорит о написании поста о свершении сделки?». The graph answers in 3.5 s — too slow before every message — so the same flush keeps
// every file's card as vectors in this element's OWN collection `threads` of the node's vector store (≈ 0.06 s a search); the core's
// per-message hook searches it with this element's key and gives the agent one line (`lib/agent-kit/memory/threads.cjs` of the core).
// The shape was measured, not guessed (912-4, the core's logs/912-4-vector-probe.mjs, twenty synthetic files, the check set): one vector
// per part of the card, the best of them is the file's score — the title with its place first, then each other part after the title
// and a line break; one text for the whole card found less (a long text dilutes a short phrase), and the state and the date in the text
// cost two of 21 phrases. 🔒 THE CONTRACT the core's hook reads: id `t-<file id>-<slot>`, refTable `tg_nodes`, refId the file's id; every
// text's first line is the title; slot 0's second line is the place in parentheses.
export const CARDS = 'threads'
/** What each slot of a card holds: the title with its place, the first words, the newest event, the gist, the next step. */
export const SLOTS = ['title', 'first', 'last', 'gist', 'next']
export const vectorId = (id, slot) => `t-${id}-${slot}`

/** A file's card as [slot, text] pairs for the vector store — an empty part has no slot. Pure.
 *  @param {Record<string, any>} thread @param {{ anchor?: Record<string, any> | null, last?: Record<string, any> | null, place: string }} at */
export function cardTexts(thread, { anchor = null, last = null, place }) {
  const title = clip(thread.title, 160)
  const out = [[0, `${title}\n(${clip(place, 200)})`]]
  if (anchor) out.push([1, `${title}\n${clip(anchor.text, 400)}`])
  if (last && last.id !== anchor?.id) out.push([2, `${title}\n${clip(last.text, 400)}`])
  if (thread.summary) out.push([3, `${title}\n${clip(thread.summary, 400)}`])
  if (thread.next_step) out.push([4, `${title}\n${clip(thread.next_step, 300)}`])
  return out
}

/** One file's card into the store: every part it has is put (the same id replaces its text — measured), a gist or a next step it no
 *  longer has is dropped. `vectors.put` throws → the flush throws and everything stays owed. */
async function putCard(vectors, job, placeOf) {
  const where = placeWith(placeOf(job.thread.project), job.path.length ? job.path : [{ id: job.thread.id, title: job.thread.title }])
  const parts = cardTexts(job.thread, { anchor: job.anchor, last: job.last, place: where })
  for (const [slot, text] of parts) await vectors.put({ id: vectorId(job.thread.id, slot), collection: CARDS, text, refTable: 'tg_nodes', refId: job.thread.id })
  const had = new Set(parts.map(([slot]) => slot))
  for (const slot of [3, 4]) if (!had.has(slot)) await vectors.drop(vectorId(job.thread.id, slot)).catch(() => null)
}

/** Write what the stores owe, in ONE graph insert: the tree when it changed since the last flush, and every thread whose card moved, with
 *  its events never mirrored; 912-4 — before it, every such file's card into the vector store (cheap first: a refused vector costs no
 *  graph insert). `learn(graph)` is the graph's insert door, `vectors` the vector store's ({ put, drop }; null — no data layer on this
 *  computer, the hook finds nothing); either throws → nothing is marked, everything stays owed (a repeated put replaces by id, a
 *  repeated graph insert of the same anchor adds no chunk — measured 912-2).
 *  @param {{ sql: (text: string, params?: unknown[]) => Promise<Record<string, any>[]>, learn: (graph: any) => Promise<unknown>,
 *    vectors?: { put: (record: { id: string, collection: string, text: string, refTable: string, refId: string }) => Promise<unknown>,
 *    drop: (id: string) => Promise<unknown> } | null, placeOf: (project: string) => string,
 *    skeleton?: { chunks: any[], entities: any[], relationships: any[] } | null, limit?: number }} opts */
export async function flush({ sql, learn, vectors = null, placeOf, skeleton = null, limit = 40 }) {
  const graph = { chunks: [], entities: [], relationships: [] }
  let tree = null
  if (skeleton) {
    const hash = createHash('sha256').update(JSON.stringify(skeleton)).digest('hex').slice(0, 16)
    if ((await mirrorState(sql, 'skeleton')) !== hash) { merge(graph, skeleton); tree = hash }
  }
  const jobs = await owed(sql, limit)
  for (const job of jobs) merge(graph, threadGraph({ ...job, place: placeOf(job.thread.project) }))
  if (!graph.chunks.length) return { threads: 0, events: 0, tree: false, cards: 0 }
  const files = vectors ? jobs.filter((j) => j.thread.kind === 'file') : []
  for (const job of files) await putCard(vectors, job, placeOf)
  await learn({ space: SPACE, ...graph })
  const events = jobs.flatMap((j) => j.fresh.map((e) => e.id))
  await markMirrored(sql, jobs.map((j) => j.thread), events)
  if (tree) await setMirrorState(sql, 'skeleton', tree)
  return { threads: jobs.length, events: events.length, tree: Boolean(tree), cards: files.length }
}

/** The keywords a function picks from the person's words for the graph's entities: content words, no endings cut — the graph matches by
 *  vectors (a stem like «доставк» is not a word to a model), up to twelve. */
export const keywords = (text) => wordsOf(text).slice(0, 12)

/** Find threads by what the person said, two layers merged (Roma 3579 — the meaning; 3571 — functions, not only AI): the graph's chunks
 *  and Thread entities above the threshold (one point each) and the words of this element's threads (`words.mjs`: their rarity as the
 *  points; a thread the graph did not name needs two matched words or one strong word). Ranked by the sum, then by who came first; read
 *  back from the database. Places (an item, a group) come back as a hint of where a new thread would live. `ask(body)` — the graph's
 *  query door; it fails → the words alone answer, and `graph` says so. 993-13 (Roma 3519: «сузить поиск … вокруг актуальных задач»):
 *  the live files first — a closed one (done, cancelled) only fills the places the live ones leave, its state on its card. */
export async function find({ sql, ask, text, limit = 3, threshold = THRESHOLD, project = null }) {
  const nodes = new Map()
  const places = []
  let n = 0
  let graph = 'ok'
  const place = (key) => { if (!places.includes(key)) places.push(key) }
  const note = (mark) => {
    const m = parseMark(mark)
    if (!m) return
    if (m.kind === 'node') {
      if (project && m.project !== project) return
      const t = nodes.get(m.id) ?? { id: m.id, graph: 0, words: 0, first: n++ }
      t.graph += 1
      nodes.set(m.id, t)
    } else place(m.kind === 'item' ? m.project : m.slug)
  }
  try {
    const res = await ask({ space: SPACE, query: String(text).slice(0, 2000), mode: 'mix', ll_keywords: keywords(text), hl_keywords: [], top_k: 20, chunk_top_k: 12, threshold })
    // 🔒 The mark is `file_path`; `origin` names whose space answered («node», an element) — ✗ 912-2: reading `origin` found nothing.
    for (const c of res?.chunks ?? []) note(c.file_path)
    for (const e of res?.entities ?? []) if (e.entity_type === 'thread' || e.entity_type === 'folder') note(e.file_path)
  } catch (e) {
    graph = String(e?.message ?? e)
  }
  for (const w of byWords(text, await searchTexts(sql, { project }))) {
    const t = nodes.get(w.id)
    if (t) t.words = w.score
    else if (w.enough) nodes.set(w.id, { id: w.id, graph: 0, words: w.score, first: n++ })
  }
  const ranked = [...nodes.values()].sort((a, b) => (b.graph + b.words) - (a.graph + a.words) || a.first - b.first)
  const read = await nodesOf(sql, ranked.map((r) => r.id))
  const files = []
  for (const r of ranked) {
    const node = read.get(r.id)
    if (!node) continue
    if (node.kind === 'folder') { place(`${node.project}/${node.id}`); continue }
    files.push({ thread: node, graph: r.graph, words: Math.round(r.words * 10) / 10 })
  }
  const candidates = [...files.filter((f) => !isClosed(f.thread.state)), ...files.filter((f) => isClosed(f.thread.state))].slice(0, limit)
  return { candidates, places: places.slice(0, 3), graph }
}
