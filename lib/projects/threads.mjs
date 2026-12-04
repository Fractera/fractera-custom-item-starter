// THE THREADS OF THE MINI APP'S PROJECTS (node step 912-2; Roma, Telegram 3577: «на вкладке Instagram ниже этого уровня только список
// чатов точно та же как и у Claude.ai»). A chat under an item of Projects is a THREAD — a record of this element's database, never a
// separate Claude session: its card (title, place, filter tags, state, the next step, a two-sentence summary) and its events, written
// once and never changed (a branch is an event with a parent). This file is the only writer of these tables: the agent's command
// (`scripts/projects.mjs`) and the element's server pass it their SQL executor — `sql(text, params) → rows` — and nothing else writes.
// 🔒 A thread keeps no date of its own: `next_entry` is the id of ITS calendar entry (data/cron.json) and the entry names its thread —
// time's one truth is the calendar (Roma 3602: «крон первичным а про активность вторично»); two truths about one moment miss a reminder.
// 🔒 The graph mirror's queue is a column, not a table: every write moves `updated_at`, the graph holds `mirrored_at`; a row with
// mirrored_at < updated_at IS a job, so a failed flush leaves it owed and the next flush takes it — no sweep, no timer (`mirror.mjs`).
// 🔒 The tables are declared HERE, once, and run by two executors — the server's schema (`lib/db/index.ts` puts this text into its
// SCHEMA) and the agent's command, which may write before the server ever opened the database.
import { randomBytes } from 'node:crypto'

export const THREAD_TABLES = `
  CREATE TABLE IF NOT EXISTS tg_threads (
    id          TEXT PRIMARY KEY NOT NULL,
    project     TEXT NOT NULL,
    title       TEXT NOT NULL,
    facets      TEXT NOT NULL DEFAULT '[]',
    state       TEXT NOT NULL DEFAULT 'open',
    summary     TEXT NOT NULL DEFAULT '',
    next_step   TEXT,
    next_entry  TEXT,
    created_at  INTEGER NOT NULL,
    updated_at  INTEGER NOT NULL,
    last_event  INTEGER NOT NULL,
    mirrored_at INTEGER
  );
  CREATE INDEX IF NOT EXISTS tg_threads_project ON tg_threads (project, last_event);
  CREATE INDEX IF NOT EXISTS tg_threads_owed ON tg_threads (mirrored_at, updated_at);
  CREATE TABLE IF NOT EXISTS tg_thread_events (
    id          TEXT PRIMARY KEY NOT NULL,
    thread      TEXT NOT NULL,
    parent      TEXT,
    at          INTEGER NOT NULL,
    happened_at INTEGER,
    kind        TEXT NOT NULL,
    text        TEXT NOT NULL,
    source      TEXT,
    parties     TEXT NOT NULL DEFAULT '[]',
    mirrored    INTEGER NOT NULL DEFAULT 0
  );
  CREATE INDEX IF NOT EXISTS tg_thread_events_thread ON tg_thread_events (thread, at);
  CREATE TABLE IF NOT EXISTS tg_mirror (
    key   TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL,
    at    INTEGER NOT NULL
  );
`

/** open — in work; waiting — someone else's move (a shop, a lawyer); done; cancelled — the thread stays, its state says why. */
export const STATES = ['open', 'waiting', 'done', 'cancelled']
/** What an event is: the person said · the agent found · decided · sent to someone · their reply · a reminder fired · done · cancelled. */
export const KINDS = ['said', 'found', 'decided', 'sent', 'reply', 'reminder', 'done', 'cancelled']

const SLUG = '[a-z0-9][a-z0-9-]{0,60}'
const PROJECT = new RegExp(`^${SLUG}/${SLUG}$`)
const ID = /^[a-z0-9]{12,40}$/

/** `<group>/<item>` of the Mini App's Projects, or null — a thread lives under an item, never higher. */
export const projectOf = (raw) => (typeof raw === 'string' && PROJECT.test(raw.trim()) ? raw.trim() : null)
/** A thread's or an event's id: lower-case latin and digits — one segment of the Mini App's address and of a graph mark. */
export const isId = (raw) => typeof raw === 'string' && ID.test(raw)
/** A new id: the time in base 36 and eight random hex letters — sortable by birth, unique for one person's data. */
export const newId = () => `${Date.now().toString(36)}${randomBytes(4).toString('hex')}`
export const nowUnix = () => Math.floor(Date.now() / 1000)

const clean = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max)
const textOf = (v, max) => String(v ?? '').replace(/\r\n/g, '\n').trim().slice(0, max)
const json = (v, fallback) => { try { const x = JSON.parse(v); return Array.isArray(x) ? x : fallback } catch { return fallback } }
/** The filter tags of a thread — the tabs of its item («Reels», «Лента»): the person's own words, at most six, each up to 24 letters. */
export function facetsOf(list) {
  const out = new Map()
  for (const f of (Array.isArray(list) ? list : []).map((x) => clean(x, 24)).filter(Boolean)) if (!out.has(f.toLowerCase())) out.set(f.toLowerCase(), f)
  return [...out.values()].slice(0, 6)
}
/** People, companies and things an event names — the graph links threads through them («компания Б» in two cases). */
export const partiesOf = (list) => [...new Set((Array.isArray(list) ? list : []).map((p) => clean(p, 80)).filter(Boolean))].slice(0, 12)

/** A row of tg_threads → the thread with its lists parsed. */
export function threadOf(row) {
  if (!row) return null
  return { ...row, facets: json(row.facets, []), mirrored_at: row.mirrored_at ?? null, next_step: row.next_step ?? null, next_entry: row.next_entry ?? null }
}
/** A row of tg_thread_events → the event with its lists parsed. */
export function eventOf(row) {
  if (!row) return null
  let source = null
  try { source = row.source ? JSON.parse(row.source) : null } catch { /* a broken source is no source */ }
  return { ...row, parties: json(row.parties, []), source, parent: row.parent ?? null, happened_at: row.happened_at ?? null }
}

export async function ensureTables(sql) {
  await sql(THREAD_TABLES.trim(), [])
}

async function mustThread(sql, id) {
  if (!isId(id)) throw new Error(`no thread «${id}»: an id is lower-case latin and digits`)
  const thread = threadOf((await sql('SELECT * FROM tg_threads WHERE id = ?', [id]))[0])
  if (!thread) throw new Error(`no thread «${id}» in this element`)
  return thread
}

async function writeEvent(sql, thread, input, at) {
  const kind = String(input.kind ?? 'said')
  if (!KINDS.includes(kind)) throw new Error(`the kind is one of ${KINDS.join(' | ')}`)
  const text = textOf(input.text, 4000)
  if (!text) throw new Error('an event needs its words')
  const parent = input.parent ? String(input.parent) : null
  if (parent) {
    const p = (await sql('SELECT thread FROM tg_thread_events WHERE id = ?', [parent]))[0]
    if (!p || p.thread !== thread) throw new Error(`the parent «${parent}» is not an event of this thread`)
  }
  const happened = Number.isInteger(input.happenedAt) ? input.happenedAt : null
  const source = input.source && typeof input.source === 'object' ? JSON.stringify(input.source) : null
  const id = newId()
  await sql('INSERT INTO tg_thread_events (id, thread, parent, at, happened_at, kind, text, source, parties) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [id, thread, parent, at, happened, kind, text, source, JSON.stringify(partiesOf(input.parties))])
  return id
}

/** A new thread under `<group>/<item>` with its first event — what the person said (the card's anchor in the graph). */
export async function addThread(sql, input) {
  const project = projectOf(input.project)
  if (!project) throw new Error('the project is <group>/<item> of the Mini App, e.g. social/instagram')
  const title = clean(input.title, 200)
  if (!title) throw new Error('a thread needs its title')
  const at = Number.isInteger(input.at) ? input.at : nowUnix()
  const id = newId()
  await sql('INSERT INTO tg_threads (id, project, title, facets, state, summary, created_at, updated_at, last_event) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [id, project, title, JSON.stringify(facetsOf(input.facets)), 'open', clean(input.summary, 600), at, at, at])
  const event = await writeEvent(sql, id, { kind: input.kind ?? 'said', text: input.text || title, parties: input.parties, source: input.source, happenedAt: input.happenedAt }, at)
  return { id, project, event }
}

/** One more event of a thread; the thread's card moves with it (its last event, its place in the list, the mirror owes it). */
export async function addEvent(sql, input) {
  const thread = await mustThread(sql, input.thread)
  const at = Number.isInteger(input.at) ? input.at : nowUnix()
  const id = await writeEvent(sql, thread.id, input, at)
  await sql('UPDATE tg_threads SET last_event = ?, updated_at = ? WHERE id = ?', [at, Math.max(at, thread.updated_at + 1), thread.id])
  return { id, thread: thread.id }
}

/** The state of a thread, with an event that says it (done and cancelled are events of their own kind; open and waiting — decided). */
export async function setState(sql, id, state, why) {
  if (!STATES.includes(state)) throw new Error(`the state is one of ${STATES.join(' | ')}`)
  const thread = await mustThread(sql, id)
  const at = nowUnix()
  const kind = state === 'done' || state === 'cancelled' ? state : 'decided'
  await writeEvent(sql, thread.id, { kind, text: textOf(why, 4000) || `state: ${state}` }, at)
  await sql('UPDATE tg_threads SET state = ?, last_event = ?, updated_at = ? WHERE id = ?', [state, at, Math.max(at, thread.updated_at + 1), thread.id])
  return { id: thread.id, state }
}

/** The next step in words and the id of its calendar entry — the date lives only in that entry (912-5 sets it on the clock). */
export async function setNext(sql, id, { step, entry } = {}) {
  const thread = await mustThread(sql, id)
  const words = clean(step, 300) || null
  const own = entry === undefined ? thread.next_entry : (clean(entry, 80) || null)
  await sql('UPDATE tg_threads SET next_step = ?, next_entry = ?, updated_at = ? WHERE id = ?', [words, own, Math.max(nowUnix(), thread.updated_at + 1), thread.id])
  return { id: thread.id, next_step: words, next_entry: own }
}

/** Two sentences of what the thread is about now — the agent rewrites them at the end of a turn that moved it. */
export async function setSummary(sql, id, summary) {
  const thread = await mustThread(sql, id)
  await sql('UPDATE tg_threads SET summary = ?, updated_at = ? WHERE id = ?', [clean(summary, 600), Math.max(nowUnix(), thread.updated_at + 1), thread.id])
  return { id: thread.id }
}

export async function getThread(sql, id) {
  if (!isId(id)) return null
  return threadOf((await sql('SELECT * FROM tg_threads WHERE id = ?', [id]))[0])
}

/** The threads of an item (or of every item), the freshest first; `facet` — only those with that tag (case-insensitive). */
export async function listThreads(sql, { project, facet, limit = 200 } = {}) {
  const rows = project
    ? await sql('SELECT * FROM tg_threads WHERE project = ? ORDER BY last_event DESC LIMIT ?', [project, limit])
    : await sql('SELECT * FROM tg_threads ORDER BY last_event DESC LIMIT ?', [limit])
  const list = rows.map(threadOf)
  if (!facet) return list
  const want = String(facet).toLowerCase()
  return list.filter((t) => t.facets.some((f) => f.toLowerCase() === want))
}

/** The tabs of an item's list: every tag its threads carry, in the order they first appear in the list. */
export const tabsOf = (threads) => facetsOf(threads.flatMap((t) => t.facets))

/** Every thread's words in one text — its title, tags, summary, next step, events and the names they carry — for the search by words
 *  (`words.mjs`); `project` — one item only. */
export async function searchTexts(sql, { project } = {}) {
  const threads = project ? await sql('SELECT * FROM tg_threads WHERE project = ?', [project]) : await sql('SELECT * FROM tg_threads', [])
  if (!threads.length) return []
  const events = project
    ? await sql('SELECT e.thread, e.text, e.parties FROM tg_thread_events e JOIN tg_threads t ON t.id = e.thread WHERE t.project = ?', [project])
    : await sql('SELECT thread, text, parties FROM tg_thread_events', [])
  const more = new Map()
  for (const e of events) more.set(e.thread, `${more.get(e.thread) ?? ''} ${e.text} ${json(e.parties, []).join(' ')}`)
  return threads.map(threadOf).map((t) => ({ id: t.id, text: [t.title, t.facets.join(' '), t.summary, t.next_step ?? '', more.get(t.id) ?? ''].join(' ') }))
}

/** The events of a thread, the newest first (the timeline's order: the top is the last event). */
export async function listEvents(sql, id) {
  if (!isId(id)) return []
  return (await sql('SELECT * FROM tg_thread_events WHERE thread = ? ORDER BY at DESC, rowid DESC', [id])).map(eventOf)
}

/** The threads the graph does not hold as they are now, with the first event (the anchor) and the events never mirrored. */
export async function owed(sql, limit = 40) {
  const threads = (await sql('SELECT * FROM tg_threads WHERE mirrored_at IS NULL OR mirrored_at < updated_at ORDER BY updated_at LIMIT ?', [limit])).map(threadOf)
  const out = []
  for (const t of threads) {
    const events = (await sql('SELECT * FROM tg_thread_events WHERE thread = ? ORDER BY at, rowid', [t.id])).map(eventOf)
    out.push({ thread: t, anchor: events[0] ?? null, last: events.at(-1) ?? null, fresh: events.filter((e) => !e.mirrored) })
  }
  return out
}

/** After the graph took them: each thread at the `updated_at` it was mirrored with (a write in between keeps it owed), each event once. */
export async function markMirrored(sql, threads, eventIds) {
  for (const t of threads) await sql('UPDATE tg_threads SET mirrored_at = ? WHERE id = ? AND updated_at = ?', [t.updated_at, t.id, t.updated_at])
  for (const id of eventIds) await sql('UPDATE tg_thread_events SET mirrored = 1 WHERE id = ?', [id])
}

export async function mirrorState(sql, key) {
  return (await sql('SELECT value FROM tg_mirror WHERE key = ?', [key]))[0]?.value ?? null
}
export async function setMirrorState(sql, key, value) {
  await sql('INSERT INTO tg_mirror (key, value, at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, at = excluded.at', [key, value, nowUnix()])
}
