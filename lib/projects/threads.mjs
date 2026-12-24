// THE TREE OF THE MINI APP'S PROJECTS BELOW AN ITEM (node step 912-2; Roma, Telegram 3614: «на любой вкладке могла быть разные
// глубина. У Instagram в следующем уровне глубины станет название аккаунта … после этого … лента или Reels и внутри … какие-то чаты»).
// Below an item (Instagram) the person's work is a tree of any depth: FOLDERS (an account, Reels) and FILES — a file is a chat, a
// THREAD of this element's database, never a separate Claude session: its card (title, state, the next step, two sentences of summary)
// and its events, newest on top (Roma 3624: each with a status — planned, in progress, done — folding open into the task, what came
// back and the result; a branch is an event with a parent). This file is the only writer of these tables: the agent's command
// (`scripts/projects.mjs`) and the element's server pass it their SQL executor — `sql(text, params) → rows` — and nothing else writes.
// 🔒 Time's one truth is the calendar (Roma 3602: «крон первичным а про активность вторично»): a file holds `next_entry` and a planned
// step holds `entry` — ids of entries in data/cron.json; a date of their own never exists, two truths about one moment miss a reminder.
// 🔒 The graph mirror's queue is a column, not a table: every change of a node moves `updated_at`, the graph holds `mirrored_at`; a row
// with mirrored_at < updated_at IS a job, so a failed flush leaves it owed and the next flush takes it — no sweep, no timer (`mirror.mjs`).
// 🔒 The tables are declared HERE, once, and run by two executors — the server's schema (`lib/db/index.ts` puts this text into its
// SCHEMA) and the agent's command, which may write before the server ever opened the database.
// 912-7: a file's ARTIFACTS — its results drawn by artifact tools — live in `tg_artifacts` (their pictures' storage ids in
// `tg_artifact_media`); `lib/projects/artifacts.mjs` is their only writer.
// 968-G1a-1: an artifact's own page on the site — the words a stranger reads first, its language, public or not — `tg_artifact_pages`.
// 918: a file's REMINDERS BY PLACE — `tg_place_reminders`, written only by `lib/projects/near.mjs` (a place is not a time: the calendar
// never holds them, and they never expire by time).
// 971-4: a file's drawn COVER — its picture's storage id, the model that drew it, when it was asked and drawn — `tg_node_covers`,
// written only by `lib/projects/covers.mjs`.
// 972: a matter's PROPOSAL before it exists — the agent's draft (place, title, the trouble, its retelling and recommendation), the
// person's press and the file it bore — `tg_matter_drafts`, written only by `lib/projects/choices.mjs`.
// 975: what makes an artifact an ARTICLE beside its text — its questions with their answers and its search words — `tg_artifact_articles`,
// written only by `lib/projects/artifacts.mjs`.
// 996-2: whose a person's place is (a Telegram id), whether it is their home or work, whether everyone of this element sees it, its address
// — `tg_place_cards` beside `tg_my_places`, written only by `lib/projects/my-places.mjs`; `tg_places.who` — whose phone gave a point.
import { randomBytes } from 'node:crypto'
import { ENGINE_TABLES } from '../engine/tables.mjs'

export const THREAD_TABLES = `
  CREATE TABLE IF NOT EXISTS tg_nodes (
    id          TEXT PRIMARY KEY NOT NULL,
    project     TEXT NOT NULL,
    parent      TEXT,
    kind        TEXT NOT NULL,
    title       TEXT NOT NULL,
    state       TEXT NOT NULL DEFAULT 'open',
    summary     TEXT NOT NULL DEFAULT '',
    next_step   TEXT,
    next_entry  TEXT,
    created_at  INTEGER NOT NULL,
    updated_at  INTEGER NOT NULL,
    last_event  INTEGER NOT NULL,
    mirrored_at INTEGER
  );
  CREATE INDEX IF NOT EXISTS tg_nodes_level ON tg_nodes (project, parent, last_event);
  CREATE INDEX IF NOT EXISTS tg_nodes_owed ON tg_nodes (mirrored_at, updated_at);
  CREATE TABLE IF NOT EXISTS tg_thread_events (
    id          TEXT PRIMARY KEY NOT NULL,
    thread      TEXT NOT NULL,
    parent      TEXT,
    at          INTEGER NOT NULL,
    happened_at INTEGER,
    kind        TEXT NOT NULL,
    text        TEXT NOT NULL,
    status      TEXT NOT NULL DEFAULT 'done',
    task        TEXT,
    got         TEXT,
    result      TEXT,
    entry       TEXT,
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
  CREATE TABLE IF NOT EXISTS tg_artifacts (
    id         TEXT PRIMARY KEY NOT NULL,
    thread     TEXT NOT NULL,
    tool       TEXT NOT NULL,
    version    TEXT NOT NULL,
    title      TEXT NOT NULL,
    body       TEXT NOT NULL DEFAULT '',
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS tg_artifacts_thread ON tg_artifacts (thread, updated_at);
  CREATE TABLE IF NOT EXISTS tg_artifact_media (
    media    TEXT PRIMARY KEY NOT NULL,
    artifact TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS tg_artifact_media_artifact ON tg_artifact_media (artifact);
  CREATE TABLE IF NOT EXISTS tg_artifact_pages (
    artifact    TEXT PRIMARY KEY NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    lang        TEXT NOT NULL DEFAULT '',
    public_at   INTEGER,
    updated_at  INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS tg_artifact_pages_public ON tg_artifact_pages (public_at);
  CREATE TABLE IF NOT EXISTS tg_artifact_articles (
    artifact   TEXT PRIMARY KEY NOT NULL,
    faq        TEXT NOT NULL DEFAULT '[]',
    keywords   TEXT NOT NULL DEFAULT '',
    updated_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS tg_event_media (
    media  TEXT PRIMARY KEY NOT NULL,
    event  TEXT NOT NULL,
    thread TEXT NOT NULL,
    type   TEXT NOT NULL,
    at     INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS tg_event_media_event ON tg_event_media (event);
  CREATE TABLE IF NOT EXISTS tg_places (
    id       TEXT PRIMARY KEY NOT NULL,
    at       INTEGER NOT NULL,
    lat      REAL NOT NULL,
    lon      REAL NOT NULL,
    accuracy REAL,
    source   TEXT NOT NULL,
    who      TEXT
  );
  CREATE INDEX IF NOT EXISTS tg_places_at ON tg_places (at);
  CREATE TABLE IF NOT EXISTS tg_event_places (
    event  TEXT PRIMARY KEY NOT NULL,
    thread TEXT NOT NULL,
    name   TEXT,
    lat    REAL,
    lon    REAL,
    source TEXT NOT NULL,
    at     INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS tg_event_places_thread ON tg_event_places (thread);
  CREATE TABLE IF NOT EXISTS tg_place_reminders (
    id         TEXT PRIMARY KEY NOT NULL,
    thread     TEXT NOT NULL,
    event      TEXT,
    name       TEXT NOT NULL,
    lat        REAL NOT NULL,
    lon        REAL NOT NULL,
    radius_m   INTEGER NOT NULL,
    words      TEXT NOT NULL,
    kind       TEXT NOT NULL DEFAULT 'note',
    state      TEXT NOT NULL DEFAULT 'armed',
    off_why    TEXT,
    inside_at  INTEGER,
    fired_at   INTEGER,
    fired_n    INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS tg_place_reminders_state ON tg_place_reminders (state, thread);
  CREATE TABLE IF NOT EXISTS tg_my_places (
    id     TEXT PRIMARY KEY NOT NULL,
    name   TEXT NOT NULL,
    lat    REAL NOT NULL,
    lon    REAL NOT NULL,
    source TEXT NOT NULL,
    at     INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS tg_place_cards (
    place      TEXT PRIMARY KEY NOT NULL,
    owner      TEXT,
    kind       TEXT NOT NULL DEFAULT 'other',
    shared     INTEGER NOT NULL DEFAULT 0,
    address    TEXT,
    updated_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS tg_place_asks (
    id      TEXT PRIMARY KEY NOT NULL,
    thread  TEXT NOT NULL,
    event   TEXT NOT NULL,
    kind    TEXT NOT NULL,
    kind_key TEXT NOT NULL,
    state   TEXT NOT NULL DEFAULT 'asked',
    place   TEXT,
    at      INTEGER NOT NULL,
    done_at INTEGER
  );
  CREATE INDEX IF NOT EXISTS tg_place_asks_kind ON tg_place_asks (kind_key, state);
  CREATE TABLE IF NOT EXISTS tg_day_asks (
    id      TEXT PRIMARY KEY NOT NULL,
    kind    TEXT NOT NULL,
    key     TEXT NOT NULL,
    day     INTEGER NOT NULL,
    data    TEXT NOT NULL,
    state   TEXT NOT NULL DEFAULT 'new',
    at      INTEGER NOT NULL,
    done_at INTEGER
  );
  CREATE INDEX IF NOT EXISTS tg_day_asks_day ON tg_day_asks (day, kind, state);
  CREATE TABLE IF NOT EXISTS tg_settings (
    key   TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL,
    at    INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS tg_node_covers (
    node     TEXT PRIMARY KEY NOT NULL,
    media    TEXT,
    model    TEXT,
    asked_at INTEGER,
    drawn_at INTEGER
  );
  CREATE INDEX IF NOT EXISTS tg_node_covers_media ON tg_node_covers (media);
  CREATE TABLE IF NOT EXISTS tg_matter_drafts (
    id        TEXT PRIMARY KEY NOT NULL,
    project   TEXT NOT NULL,
    title     TEXT NOT NULL,
    text      TEXT NOT NULL,
    retold    TEXT NOT NULL,
    recommend TEXT NOT NULL,
    at        INTEGER NOT NULL,
    chosen    TEXT,
    chosen_at INTEGER,
    file      TEXT
  );
  CREATE INDEX IF NOT EXISTS tg_matter_drafts_at ON tg_matter_drafts (at);
`

/** A file's state: open — in work; waiting — someone else's move (a shop, a lawyer); done; cancelled — it stays, its state says why. */
export const STATES = ['open', 'waiting', 'done', 'cancelled']
/** What an event is: the person said · the agent found · decided · sent to someone · their reply · a reminder fired · done · cancelled. */
export const KINDS = ['said', 'found', 'decided', 'sent', 'reply', 'reminder', 'done', 'cancelled']
/** Where an event stands (Roma 3624): planned — on the clock, not yet; active — in progress; done. */
export const STATUSES = ['planned', 'active', 'done']

const SLUG = '[a-z0-9][a-z0-9-]{0,60}'
const PROJECT = new RegExp(`^${SLUG}/${SLUG}$`)
const ID = /^[a-z0-9]{12,40}$/
const DEPTH = 32

/** `<group>/<item>` of the Mini App's Projects, or null — the tree lives under an item, never higher. */
export const projectOf = (raw) => (typeof raw === 'string' && PROJECT.test(raw.trim()) ? raw.trim() : null)
/** A node's or an event's id: lower-case latin and digits — one segment of the Mini App's address and of a graph mark. */
export const isId = (raw) => typeof raw === 'string' && ID.test(raw)
/** A new id: the time in base 36 and eight random hex letters — sortable by birth, unique for one person's data. */
export const newId = () => `${Date.now().toString(36)}${randomBytes(4).toString('hex')}`
export const nowUnix = () => Math.floor(Date.now() / 1000)

const clean = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max)
const textOf = (v, max) => String(v ?? '').replace(/\r\n/g, '\n').trim().slice(0, max)
const json = (v, fallback) => { try { const x = JSON.parse(v); return Array.isArray(x) ? x : fallback } catch { return fallback } }
/** People, companies and things an event names — the graph links files through them («компания Б» in two cases). */
export const partiesOf = (list) => [...new Set((Array.isArray(list) ? list : []).map((p) => clean(p, 80)).filter(Boolean))].slice(0, 12)

/** A row of tg_nodes → the node. */
export function nodeOf(row) {
  if (!row) return null
  return { ...row, parent: row.parent ?? null, mirrored_at: row.mirrored_at ?? null, next_step: row.next_step ?? null, next_entry: row.next_entry ?? null }
}
/** A row of tg_thread_events → the event with its lists parsed. */
export function eventOf(row) {
  if (!row) return null
  let source = null
  try { source = row.source ? JSON.parse(row.source) : null } catch { /* a broken source is no source */ }
  return { ...row, parties: json(row.parties, []), source, parent: row.parent ?? null, happened_at: row.happened_at ?? null,
    task: row.task ?? null, got: row.got ?? null, result: row.result ?? null, entry: row.entry ?? null }
}

export async function ensureTables(sql) {
  await sql(THREAD_TABLES.trim(), [])
  await sql(ENGINE_TABLES.trim(), [])
}

export async function getNode(sql, id) {
  if (!isId(id)) return null
  return nodeOf((await sql('SELECT * FROM tg_nodes WHERE id = ?', [id]))[0])
}
/** 993-13: many nodes in one query — Map id → node; an id that is not one, or holds nothing, is absent. */
export async function nodesOf(sql, ids) {
  const list = [...new Set(ids)].filter(isId)
  if (!list.length) return new Map()
  const rows = await sql(`SELECT * FROM tg_nodes WHERE id IN (${list.map(() => '?').join(', ')})`, list)
  return new Map(rows.map(nodeOf).map((n) => [n.id, n]))
}
/** A file (a chat) by its id, or null — a folder or nothing. */
export const getThread = async (sql, id) => { const n = await getNode(sql, id); return n && n.kind === 'file' ? n : null }

async function mustNode(sql, id, kind) {
  const node = await getNode(sql, id)
  if (!node) throw new Error(`no ${kind ?? 'node'} «${id}» in this element`)
  if (kind && node.kind !== kind) throw new Error(`«${id}» is a ${node.kind}, not a ${kind}`)
  return node
}

/** Where a new node goes: the item, or a folder of the same item. */
async function placeOf(sql, input) {
  const project = projectOf(input.project)
  if (!project) throw new Error('the project is <group>/<item> of the Mini App, e.g. social/instagram')
  if (!input.parent) return { project, parent: null }
  const folder = await mustNode(sql, input.parent, 'folder')
  if (folder.project !== project) throw new Error(`the folder «${folder.id}» lives under ${folder.project}, not ${project}`)
  return { project, parent: folder.id }
}

/** The newest moment moves up the folders above a node — a folder's place in «Новые» is its freshest file's. */
export async function bump(sql, parent, at) {
  let id = parent
  for (let i = 0; id && i < DEPTH; i++) {
    await sql('UPDATE tg_nodes SET last_event = MAX(last_event, ?) WHERE id = ?', [at, id])
    id = (await sql('SELECT parent FROM tg_nodes WHERE id = ?', [id]))[0]?.parent ?? null
  }
}

/** A new folder under the item or under a folder of it — an account, «Reels», anything of the person's. */
export async function addFolder(sql, input) {
  const { project, parent } = await placeOf(sql, input)
  const title = clean(input.title, 120)
  if (!title) throw new Error('a folder needs its name')
  const at = Number.isInteger(input.at) ? input.at : nowUnix()
  const id = newId()
  await sql('INSERT INTO tg_nodes (id, project, parent, kind, title, created_at, updated_at, last_event) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [id, project, parent, 'folder', title, at, at, at])
  await bump(sql, parent, at)
  return { id, project, parent }
}

/** A checked row of tg_thread_events, not yet written: the engine keeps it with its fact (`lib/engine/hand.mjs`), a plain record is inserted at once. */
export async function recordRow(sql, thread, input, at) {
  const kind = String(input.kind ?? 'said')
  if (!KINDS.includes(kind)) throw new Error(`the kind is one of ${KINDS.join(' | ')}`)
  const status = String(input.status ?? 'done')
  if (!STATUSES.includes(status)) throw new Error(`the status is one of ${STATUSES.join(' | ')}`)
  const text = textOf(input.text, 4000)
  if (!text) throw new Error('an event needs its words')
  const parent = input.parent ? String(input.parent) : null
  if (parent) {
    const p = (await sql('SELECT thread FROM tg_thread_events WHERE id = ?', [parent]))[0]
    if (!p || p.thread !== thread) throw new Error(`the parent «${parent}» is not an event of this matter`)
  }
  // 912-5: a planned step on the clock gets its id before its calendar entry is written
  if (input.id !== undefined && !isId(input.id)) throw new Error(`«${String(input.id).slice(0, 40)}» is not an event id`)
  return { id: input.id ?? newId(), thread, parent, at, happened_at: Number.isInteger(input.happenedAt) ? input.happenedAt : null, kind, text, status, task: textOf(input.task, 2000) || null,
    got: textOf(input.got, 2000) || null, result: textOf(input.result, 2000) || null, entry: clean(input.entry, 80) || null,
    source: input.source && typeof input.source === 'object' ? JSON.stringify(input.source) : null, parties: JSON.stringify(partiesOf(input.parties)) }
}

async function writeEvent(sql, thread, input, at) {
  const row = await recordRow(sql, thread, input, at), keys = Object.keys(row)
  await sql(`INSERT INTO tg_thread_events (${keys.join(', ')}) VALUES (${keys.map(() => '?').join(', ')})`, Object.values(row))
  return row.id
}

/** A new file (a chat) under the item or a folder, with its first event — what the person said (the card's anchor in the graph). */
export async function addThread(sql, input) {
  const { project, parent } = await placeOf(sql, input)
  const title = clean(input.title, 200)
  if (!title) throw new Error('a matter needs its title')
  const at = Number.isInteger(input.at) ? input.at : nowUnix()
  const id = newId()
  await sql('INSERT INTO tg_nodes (id, project, parent, kind, title, state, summary, created_at, updated_at, last_event) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [id, project, parent, 'file', title, 'open', clean(input.summary, 600), at, at, at])
  const event = await writeEvent(sql, id, { kind: input.kind ?? 'said', text: input.text || title, parties: input.parties, source: input.source, happenedAt: input.happenedAt }, at)
  await bump(sql, parent, at)
  return { id, project, parent, event }
}

/** One more event of a file; its card moves with it (its last event, its place in the lists, the mirror owes it). */
export async function addEvent(sql, input) {
  const file = await mustNode(sql, input.thread, 'file')
  const at = Number.isInteger(input.at) ? input.at : nowUnix()
  const id = await writeEvent(sql, file.id, input, at)
  await sql('UPDATE tg_nodes SET last_event = MAX(last_event, ?), updated_at = ? WHERE id = ?', [at, Math.max(at, file.updated_at + 1), file.id])
  await bump(sql, file.parent, at)
  return { id, thread: file.id }
}

/** 916 (Roma, Telegram 3994: «пользователь прислал видео … прямо в хронологии маленьком окошке посмотреть это видео»): a photo or a video
 *  of a step — kept in this element's storage, its id and type here; only the Mini App's locked door serves it. */
export async function addEventMedia(sql, { event, media, type }) {
  const row = (await sql('SELECT thread FROM tg_thread_events WHERE id = ?', [event]))[0]
  if (!row) throw new Error(`no step ${event}`)
  if (!/^[A-Za-z0-9][A-Za-z0-9-]{7,63}$/.test(String(media))) throw new Error('not a storage id')
  if (!/^(image|video)\/[a-z0-9.+-]+$/.test(String(type))) throw new Error(`not a photo or a video: ${type}`)
  await sql('INSERT OR REPLACE INTO tg_event_media (media, event, thread, type, at) VALUES (?, ?, ?, ?, ?)', [media, event, row.thread, type, nowUnix()])
}

/** 916: the media of these steps, by step id, oldest first. */
export async function mediaOfEvents(sql, events) {
  const out = new Map()
  if (!events.length) return out
  for (const r of await sql(`SELECT media, event, type FROM tg_event_media WHERE event IN (${events.map(() => '?').join(', ')}) ORDER BY at, media`, events)) {
    out.set(r.event, [...(out.get(r.event) ?? []), { id: r.media, type: r.type }])
  }
  return out
}

/** 916: the type of a step's media by its storage id, or null — the Mini App's door serves only these and the artifacts' pictures. */
export async function eventMediaType(sql, media) {
  return (await sql('SELECT type FROM tg_event_media WHERE media = ?', [String(media)]))[0]?.type ?? null
}

// ── the hand of before (v0.3.331): the three below change a matter past the engine. The product tells `lib/engine/` instead (check:one-hand refuses them there); the samples
// write by them what `takeIn` takes in. ──

/** A step moves (Roma 3624): planned → active → done, with what came back and the result; the file's card moves with it. */
export async function setStep(sql, id, status, { got, result } = {}) {
  if (!STATUSES.includes(status)) throw new Error(`the status is one of ${STATUSES.join(' | ')}`)
  const ev = eventOf((await sql('SELECT * FROM tg_thread_events WHERE id = ?', [id]))[0])
  if (!ev) throw new Error(`no event «${id}» in this element`)
  await sql('UPDATE tg_thread_events SET status = ?, got = COALESCE(?, got), result = COALESCE(?, result) WHERE id = ?',
    [status, textOf(got, 2000) || null, textOf(result, 2000) || null, id])
  const file = await mustNode(sql, ev.thread, 'file')
  const at = nowUnix()
  await sql('UPDATE tg_nodes SET last_event = MAX(last_event, ?), updated_at = ? WHERE id = ?', [at, Math.max(at, file.updated_at + 1), file.id])
  await bump(sql, file.parent, at)
  return { id, status, thread: file.id }
}

/** The state of a file, with an event that says it (done and cancelled are events of their own kind; open and waiting — decided). */
export async function setState(sql, id, state, why) {
  if (!STATES.includes(state)) throw new Error(`the state is one of ${STATES.join(' | ')}`)
  const file = await mustNode(sql, id, 'file')
  const at = nowUnix()
  const kind = state === 'done' || state === 'cancelled' ? state : 'decided'
  await writeEvent(sql, file.id, { kind, text: textOf(why, 4000) || `state: ${state}` }, at)
  await sql('UPDATE tg_nodes SET state = ?, last_event = MAX(last_event, ?), updated_at = ? WHERE id = ?', [state, at, Math.max(at, file.updated_at + 1), file.id])
  await bump(sql, file.parent, at)
  return { id: file.id, state }
}

/** The next step in words and the id of its calendar entry — the date lives only in that entry (912-5 sets it on the clock).
 *  @param {(text: string, params?: unknown[]) => Promise<Record<string, any>[]>} sql
 *  @param {string} id
 *  @param {{ step?: string | null, entry?: string | null, holding?: string | null }} [next] — `holding` (914): write only while the file
 *  still holds that entry (the element's minute arms a check; the agent's command may have set a time in between) — else `skipped`. */
export async function setNext(sql, id, { step, entry, holding } = {}) {
  const file = await mustNode(sql, id, 'file')
  if (holding !== undefined && file.next_entry !== holding) return { id: file.id, skipped: true, next_step: file.next_step, next_entry: file.next_entry }
  const words = clean(step, 300) || null
  const own = entry === undefined ? file.next_entry : (clean(entry, 80) || null)
  await sql('UPDATE tg_nodes SET next_step = ?, next_entry = ?, updated_at = ? WHERE id = ?', [words, own, Math.max(nowUnix(), file.updated_at + 1), file.id])
  return { id: file.id, next_step: words, next_entry: own }
}

// ── the hand of before ends here ──

/** Two sentences of what the file is about now — the agent rewrites them at the end of a turn that moved it. */
export async function setSummary(sql, id, summary) {
  const file = await mustNode(sql, id, 'file')
  await sql('UPDATE tg_nodes SET summary = ?, updated_at = ? WHERE id = ?', [clean(summary, 600), Math.max(nowUnix(), file.updated_at + 1), file.id])
  return { id: file.id }
}

/** One level: the folders and files directly under the item (`parent` none) or under a folder, the freshest first.
 *  @param {(text: string, params?: unknown[]) => Promise<Record<string, any>[]>} sql
 *  @param {{ project: string, parent?: string | null }} level */
export async function children(sql, { project, parent = null }) {
  const rows = parent
    ? await sql('SELECT * FROM tg_nodes WHERE project = ? AND parent = ? ORDER BY last_event DESC', [project, parent])
    : await sql('SELECT * FROM tg_nodes WHERE project = ? AND parent IS NULL ORDER BY last_event DESC', [project])
  return rows.map(nodeOf)
}

/** The folders from the item down to a node, the node last — the path a screen shows under its title. */
export async function pathOf(sql, id) {
  const out = []
  let node = await getNode(sql, id)
  for (let i = 0; node && i < DEPTH; i++) {
    out.unshift({ id: node.id, kind: node.kind, title: node.title })
    node = node.parent ? await getNode(sql, node.parent) : null
  }
  return out
}

/** Every file under a level: an item (`project`), a folder (`folder`), or many items at once (`projects` — a group, a section).
 *  @param {(text: string, params?: unknown[]) => Promise<Record<string, any>[]>} sql
 *  @param {{ project?: string | null, folder?: string | null, projects?: string[] | null }} scope */
export async function filesUnder(sql, { project = null, folder = null, projects = null }) {
  if (folder) {
    return (await sql(`WITH RECURSIVE sub(id) AS (SELECT id FROM tg_nodes WHERE id = ? UNION ALL SELECT n.id FROM tg_nodes n JOIN sub ON n.parent = sub.id)
      SELECT n.* FROM tg_nodes n JOIN sub ON n.id = sub.id WHERE n.kind = 'file'`, [folder])).map(nodeOf)
  }
  const list = projects ?? (project ? [project] : [])
  if (!list.length) return []
  return (await sql(`SELECT * FROM tg_nodes WHERE kind = 'file' AND project IN (${list.map(() => '?').join(', ')})`, list)).map(nodeOf)
}

/** The three numbers of a level (Roma 3614): records — files under it; with tasks — the files that hold an entry of the calendar which
 *  is on (their next step or a planned step); today — those entries that fire today. `checks` — `entryChecks()` of lib/cron/occurs.mjs. */
export async function numbersOf(sql, files, checks) {
  if (!files.length) return { records: 0, withTasks: 0, today: 0 }
  const planned = await sql(`SELECT thread, entry FROM tg_thread_events WHERE status = 'planned' AND entry IS NOT NULL AND thread IN (${files.map(() => '?').join(', ')})`, files.map((f) => f.id))
  const entries = new Map(files.map((f) => [f.id, new Set(f.next_entry ? [f.next_entry] : [])]))
  for (const p of planned) entries.get(p.thread)?.add(p.entry)
  let withTasks = 0
  const today = new Set()
  for (const ids of entries.values()) {
    const on = [...ids].filter((id) => checks.active(id))
    if (on.length) withTasks++
    for (const id of on) if (checks.today(id)) today.add(id)
  }
  return { records: files.length, withTasks, today: today.size }
}

/** A file's own three numbers: its records (events), the steps that hold a calendar entry which is on, the ones firing today. */
export function fileNumbers(file, events, checks) {
  const ids = new Set([file.next_entry, ...events.filter((e) => e.status === 'planned').map((e) => e.entry)].filter(Boolean))
  const on = [...ids].filter((id) => checks.active(id))
  return { records: events.length, withTasks: on.length, today: on.filter((id) => checks.today(id)).length }
}

/** Every file's words in one text — its title, summary, next step, events and the names they carry — for the search by words
 *  (`words.mjs`); `project` — one item only.
 *  @param {(text: string, params?: unknown[]) => Promise<Record<string, any>[]>} sql
 *  @param {{ project?: string | null }} [opts] */
export async function searchTexts(sql, { project } = {}) {
  const files = project ? await sql("SELECT * FROM tg_nodes WHERE kind = 'file' AND project = ?", [project]) : await sql("SELECT * FROM tg_nodes WHERE kind = 'file'", [])
  if (!files.length) return []
  const events = project
    ? await sql('SELECT e.thread, e.text, e.task, e.got, e.result, e.parties FROM tg_thread_events e JOIN tg_nodes t ON t.id = e.thread WHERE t.project = ?', [project])
    : await sql('SELECT thread, text, task, got, result, parties FROM tg_thread_events', [])
  const more = new Map()
  for (const e of events) more.set(e.thread, `${more.get(e.thread) ?? ''} ${e.text} ${e.task ?? ''} ${e.got ?? ''} ${e.result ?? ''} ${json(e.parties, []).join(' ')}`)
  return files.map(nodeOf).map((t) => ({ id: t.id, text: [t.title, t.summary, t.next_step ?? '', more.get(t.id) ?? ''].join(' ') }))
}

/** The most a brief may carry — the agent reads it before the person's words (node step 912-3, ≤ 600 characters). */
export const BRIEF_MAX = 600

/** A chat's brief for its agent when the person comes from the Mini App (912-3; Roma, Telegram 3570: «предустановленное сообщение которое
 *  позволит агенту понять всю предварительную информацию»): where it lives and its state, the step they pressed (when they pressed one),
 *  the gist, the next step, the open steps, the last ones — enough to go on without a question. Pure: `events` the newest first
 *  (`listEvents`), `place` the titles above it. A snapshot of the moment of the press; the fresh state is `npm run projects -- brief`.
 *  @param {{ node: Record<string, any>, events: Record<string, any>[], place: string, focus?: string | null }} input */
export function briefOf({ node, events, place, focus = null }) {
  const c = (s, n) => { const t = clean(s, 10_000); return t.length > n ? `${t.slice(0, n - 1)}…` : t }
  const parts = [`«${c(node.title, 120)}» in ${c(place, 160)} · ${node.state}`]
  const pressed = focus ? events.find((e) => e.id === focus) : null
  if (pressed) {
    const more = [pressed.task && `task: ${c(pressed.task, 140)}`, pressed.got && `got: ${c(pressed.got, 120)}`, pressed.result && `result: ${c(pressed.result, 120)}`].filter(Boolean)
    parts.push(`the step they pressed: ${pressed.kind}, ${pressed.status} — «${c(pressed.text, 140)}»${more.length ? ` (${more.join('; ')})` : ''}`)
  }
  if (node.summary) parts.push(`gist: ${c(node.summary, 200)}`)
  if (node.next_step) parts.push(`next: ${c(node.next_step, 140)}`)
  const rest = events.filter((e) => e.id !== focus)
  const open = rest.filter((e) => e.status !== 'done').slice(0, 3)
  if (open.length) parts.push(`open: ${open.map((e) => `${e.status} «${c(e.text, 80)}»`).join('; ')}`)
  const last = rest.filter((e) => e.status === 'done').slice(0, 3)
  if (last.length) parts.push(`last: ${last.map((e) => `${e.kind} «${c(e.text, 80)}»`).join('; ')}`)
  const tail = ` · all of it: npm run projects -- brief ${node.id}`
  const body = parts.join(' · ')
  return body.length + tail.length > BRIEF_MAX ? `${body.slice(0, BRIEF_MAX - tail.length - 1)}…${tail}` : body + tail
}

/** The events of a file, the newest first (the timeline's order: the top is the last event). */
export async function listEvents(sql, id) {
  if (!isId(id)) return []
  return (await sql('SELECT * FROM tg_thread_events WHERE thread = ? ORDER BY at DESC, rowid DESC', [id])).map(eventOf)
}

/** The nodes the graph does not hold as they are now — a folder with its path; a file with its path, its first event (the anchor), its
 *  newest and the events never mirrored. */
export async function owed(sql, limit = 40) {
  const nodes = (await sql('SELECT * FROM tg_nodes WHERE mirrored_at IS NULL OR mirrored_at < updated_at ORDER BY updated_at LIMIT ?', [limit])).map(nodeOf)
  const out = []
  for (const node of nodes) {
    const path = await pathOf(sql, node.id)
    if (node.kind !== 'file') { out.push({ thread: node, path, anchor: null, last: null, fresh: [] }); continue }
    const events = (await sql('SELECT * FROM tg_thread_events WHERE thread = ? ORDER BY at, rowid', [node.id])).map(eventOf)
    out.push({ thread: node, path, anchor: events[0] ?? null, last: events.at(-1) ?? null, fresh: events.filter((e) => !e.mirrored) })
  }
  return out
}

/** After the graph took them: each node at the `updated_at` it was mirrored with (a write in between keeps it owed), each event once. */
export async function markMirrored(sql, nodes, eventIds) {
  for (const t of nodes) await sql('UPDATE tg_nodes SET mirrored_at = ? WHERE id = ? AND updated_at = ?', [t.updated_at, t.id, t.updated_at])
  for (const id of eventIds) await sql('UPDATE tg_thread_events SET mirrored = 1 WHERE id = ?', [id])
}

export async function mirrorState(sql, key) {
  return (await sql('SELECT value FROM tg_mirror WHERE key = ?', [key]))[0]?.value ?? null
}
export async function setMirrorState(sql, key, value) {
  await sql('INSERT INTO tg_mirror (key, value, at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, at = excluded.at', [key, value, nowUnix()])
}
